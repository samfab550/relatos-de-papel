/* Relatos de Papel · Área administrativa como ventana modal de la tienda.
   No tiene login propio: recibe la cuenta ya autenticada en la tienda (personal del panel). */
import { useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { html, api, csv, money, norm, go, useRoute, NavLink, useTheme, useCollection, useAuth, useToast, usePanel,
  AuthCtx, PanelCtx, SaleCtx, ToastProvider, SaleProvider, ThemeToggle, Modal, Confirm, Form, Bar, Head, Tag } from './core.js';
import { NAV, TILES, MODS, Picker } from './modulos.js';
import { setToken } from '../api/client.js'; // al cambiar la clave, el servidor emite un token nuevo
import './admin.css';

/* ───────── Módulo CRUD genérico: tabla + formulario lateral + ventanas ───────── */
function Crud({ m }) {
  const { user } = useAuth(), toast = useToast(), [, dispatch] = useContext(SaleCtx);
  const { items, loading, save, remove } = useCollection(m.col), aux = useCollection(m.needs).items;
  const [q, setQ] = useState(''), dq = useDeferredValue(q), [fk, setFk] = useState('*'), [selId, setSelId] = useState(null), [modal, setModal] = useState(null);
  const fields = useMemo(() => m.fields(aux), [m, aux]);
  const rows = useMemo(() => {
    const t = norm(dq), sv = m.sv || ((r, k) => r[k]);
    return items.filter(r => {
      if (m.status && fk !== '*' && !m.status(fk, r)) return false;
      const ks = !m.status && fk !== '*' ? [fk] : m.search;
      return !t || ks.some(k => norm(sv(r, k, aux)).includes(t));
    });
  }, [items, dq, fk, m, aux]);
  const sel = items.find(x => x.id === selId), side = m.side !== false;
  const init = useMemo(() => (sel ? (m.fill ? m.fill(sel, user) : sel) : null), [sel, m, user]);
  const close = useCallback(() => setModal(null), []);
  const guardar = async v => { await save(v); toast('Guardado correctamente'); setModal(null); };
  const editar = r => (m.editModal ? setModal({ type: 'edit', init: r }) : setSelId(r.id));
  const exportar = () => { csv('cupones.csv', m.cols.map(c => c[1]), rows.map(r => [r.codigo, r.descuento + '%', r.usos, r.limiteUsuario, r.desde, r.hasta])); toast('Lista exportada'); };
  const crear = html`${m.exportar && html`<button className="btn sec" onClick=${exportar}>Exportar</button>`}${!m.noNew && html`<button className="btn pri" onClick=${() => setModal({ type: 'new', init: m.blank || {} })}>${m.newLabel || 'Nuevo'}</button>`}`;
  return html`<section>
    <${Head} crumb=${m.crumb} title=${m.title} sub=${m.sub}>${crear}<//>
    <div className=${'split' + (side ? '' : ' one')}>
      <div className="card">
        <${Bar} q=${q} setQ=${setQ} fk=${fk} setFk=${setFk} filters=${m.filters} ph=${'Buscar en ' + m.crumb.toLowerCase() + '…'}/>
        <div className="tw"><table><thead><tr>${m.cols.map(c => html`<th key=${c[0]}>${c[1]}</th>`)}<th><span className="sr">Acciones</span></th></tr></thead><tbody>
          ${rows.map(r => html`<tr key=${r.id} className=${r.id === selId ? 'sel' : ''} tabIndex="0" onClick=${() => side && setSelId(r.id)} onKeyDown=${e => e.key === 'Enter' && side && setSelId(r.id)}>
            ${m.cols.map(c => html`<td key=${c[0]}>${c[2] ? c[2](r, aux) : r[c[0]]}</td>`)}
            <td className="act">
              ${(m.btns || []).map(b => html`<button key=${b[2]} className=${'btn sm ' + b[1]} onClick=${e => { e.stopPropagation(); if (b[2] === 'pick') m.pick(r, { dispatch }); else setModal({ type: b[2], id: r.id }); }}>${b[0]}</button>`)}
              ${m.edit !== null && html`<button className="btn sm sec" onClick=${e => { e.stopPropagation(); editar(m.fill ? m.fill(r, user) : r); }}>${m.edit || 'Editar'}</button>`}
              ${!m.noDel && html`<button className="btn sm ghost" onClick=${e => { e.stopPropagation(); setModal({ type: 'del', id: r.id }); }}>Borrar</button>`}</td></tr>`)}
        </tbody></table>${!rows.length && html`<p className="empty muted">${loading ? 'Cargando…' : 'No hay registros que coincidan.'}</p>`}</div>
        <p className="count muted">Mostrando ${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}</p>
      </div>
      ${side && html`<aside className="card side"><header><h2>${m.editTitle}</h2><${Tag} k="ed">Edición<//></header>
        ${init ? html`<${Form} fields=${fields} init=${init} label=${m.saveLabel} check=${m.check} onSubmit=${guardar}/>` : html`<p className="muted">Selecciona un registro de la tabla para ${(m.edit || 'editar').toLowerCase()}lo.</p>`}</aside>`}
    </div>
    ${modal && (modal.type === 'new' || modal.type === 'edit') && html`<${Modal} title=${m.modal[0]} sub=${m.modal[1]} onClose=${close}><${Form} fields=${fields} init=${modal.init} label="Guardar" check=${m.check} onSubmit=${guardar}/><//>`}
    ${modal && modal.type === 'del' && html`<${Confirm} title=${m.del[0]} text=${m.del[1]} onNo=${close} onYes=${async () => { try { await remove(modal.id); setSelId(s => (s === modal.id ? null : s)); toast('Registro eliminado'); } catch (e) { toast(e.message, 'err'); } close(); }}/>`}
    ${modal && m.Modal && !['new', 'edit', 'del'].includes(modal.type) && items.find(x => x.id === modal.id) && html`<${m.Modal} rec=${items.find(x => x.id === modal.id)} close=${close} save=${save}/>`}
  </section>`;
}

/* ───────── Venta en mostrador (descuenta el mismo stock que la tienda en línea) ───────── */
function Ventas() {
  const { items: libros, reload } = useCollection('libros'), toast = useToast(), [s, d] = useContext(SaleCtx);
  const [pick, setPick] = useState(false), [busy, setBusy] = useState(false);
  const lines = useMemo(() => s.lineas.map(l => ({ ...l, b: libros.find(b => b.id === l.id) })).filter(l => l.b), [s.lineas, libros]);
  const sub = useMemo(() => lines.reduce((a, l) => a + l.b.precio * l.cant, 0), [lines]), iva = Math.round(sub * 15) / 100, total = Math.round((sub + iva) * 100) / 100;
  const pagar = async () => {
    if (!s.cliente) return toast('Selecciona un cliente antes de pagar', 'err');
    if (!/^\d{10,13}$/.test(s.ci)) return toast('La CI debe tener entre 10 y 13 dígitos', 'err');
    if (!lines.length) return toast('Añade al menos un libro', 'err');
    setBusy(true);
    try { const v = await api('/ventas', { method: 'POST', body: { clienteId: s.cliente.id, ci: s.ci, items: lines.map(l => ({ id: l.id, cant: l.cant })) } }); toast(`Venta ${v.numero} registrada · ${money(v.total)}`); d({ t: 'reset' }); reload(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return html`<section><${Head} crumb="Ventas en tienda" title="Venta en mostrador" sub="Registra una compra presencial: cliente, libros y pago."/>
    <div className="venta"><div className="stack">
      <div className="card"><h2>Cliente</h2><div className="grid" style=${{ marginTop: 14 }}>
        <div className="fld"><div className="row2"><div className="fld"><label htmlFor="vcli">Cliente</label><input id="vcli" readOnly value=${s.cliente ? s.cliente.nombre : ''} placeholder="Ningún cliente seleccionado"/></div>
          <button className="btn sec" onClick=${() => go('contactos')}>Buscar cliente</button></div></div>
        <div className="fld"><label htmlFor="vci">CI</label><input id="vci" inputMode="numeric" maxLength="13" value=${s.ci} onChange=${e => d({ t: 'ci', v: e.target.value.replace(/\D/g, '') })}/></div></div></div>
      <div className="card"><div className="head" style=${{ margin: '0 0 8px' }}><h2>Libros de la venta</h2><button className="btn tonal sm" onClick=${() => setPick(true)}>Añadir libro</button></div>
        <div className="tw"><table><thead><tr><th>Código</th><th>Título</th><th>PVP</th><th>Cant.</th><th/></tr></thead><tbody>
          ${lines.map(l => html`<tr key=${l.id}><td>${l.b.codigo}</td><td>${l.b.titulo}</td><td>${money(l.b.precio)}</td>
            <td><input className="qty" type="number" min="1" max=${l.b.stock} aria-label=${'Cantidad de ' + l.b.titulo} value=${l.cant} onChange=${e => d({ t: 'cant', id: l.id, v: Math.max(1, Math.min(l.b.stock, e.target.valueAsNumber || 1)) })}/></td>
            <td className="act"><button className="btn ghost sm" onClick=${() => d({ t: 'del', id: l.id })}>Quitar</button></td></tr>`)}</tbody></table>
          ${!lines.length && html`<p className="empty muted">Aún no hay libros en la venta.</p>`}</div></div></div>
      <aside className="card side"><h2>Resumen</h2><div className="sum" style=${{ margin: '16px 0 20px' }}>
        <div><span className="muted">Subtotal</span><span>${money(sub)}</span></div><div><span className="muted">Impuestos (15 %)</span><span>${money(iva)}</span></div>
        <div className="tot"><span>Total</span><span>${money(total)}</span></div></div>
        <button className="btn pri full" onClick=${pagar} disabled=${busy}>${busy ? 'Procesando…' : 'Pagar'}</button></aside></div>
    ${pick && html`<${Picker} title="Añadir libro" sub="Elige un título disponible en stock." single items=${libros.filter(b => b.stock > 0 && b.activo !== false)} nameKey="titulo" cols=${[['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['stock', 'Stock'], ['precio', 'PVP', r => money(r.precio)]]} filters=${[['autor', 'Autor'], ['titulo', 'Título']]} ph="Buscar por título, autor o código" onClose=${() => setPick(false)} onSave=${id => { d({ t: 'add', id }); setPick(false); }}/>`}
  </section>`;
}

/* ───────── Cambio de clave temporal del personal ───────── */
function CambiarClave() {
  const { onUserChange } = useAuth(), { close } = usePanel(), toast = useToast(), [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState('');
  const enviar = async e => {
    e.preventDefault();
    if (a.length < 8) return setErr('Usa al menos 8 caracteres');
    if (a !== b) return setErr('Las claves no coinciden');
    try { const r = await api('/clave', { method: 'POST', body: { nueva: a } }); setToken(r.token); await onUserChange(); toast('Clave actualizada'); } catch (x) { setErr(x.message); }
  };
  return html`<${Modal} title="Crea tu clave personal" sub="Tu clave temporal debe cambiarse antes de usar el panel." onClose=${close}>
    <form className="grid" onSubmit=${enviar}><div className="fld"><label htmlFor="n1">Nueva clave</label><input id="n1" type="password" autoComplete="new-password" value=${a} onChange=${e => setA(e.target.value)}/></div>
    <div className="fld"><label htmlFor="n2">Repite la clave</label><input id="n2" type="password" autoComplete="new-password" value=${b} onChange=${e => setB(e.target.value)}/></div>
    ${err && html`<p className="err" role="alert">${err}</p>`}<div className="fld"><button className="btn pri full">Guardar clave</button></div>
    <div className="fld"><button type="button" className="btn ghost full" onClick=${close}>Ahora no (volver a la tienda)</button></div></form><//>`;
}

/* ───────── Resumen y estructura general ───────── */
function Dashboard() {
  const { can } = useAuth();
  return html`<section><div className="head"><div><h1>Panel de administración</h1><p className="muted">Accede rápidamente a cada módulo. Los datos son los mismos que usa la tienda en línea.</p></div></div>
    <div className="tiles">${NAV.filter(n => n[0] && can(n[0])).map(([k, l]) => html`<${NavLink} key=${k} to=${k} className="tile"><span className="ic" aria-hidden="true">${TILES[k][0]}</span><div><h3>${l}</h3><p>${TILES[k][1]}</p></div><span className="go" aria-hidden="true">›</span><//>`)}</div></section>`;
}
function Shell({ tema, alternarTema }) {
  const { user, can } = useAuth(), { close } = usePanel(), route = useRoute(), key = route.split('/')[0];
  let view;
  if (key === '') view = html`<${Dashboard}/>`;
  else if (!MODS[key] && key !== 'ventas') view = html`<p className="card">Sección no encontrada. <${NavLink} to="">Volver al resumen<//></p>`;
  else if (!can(key)) view = html`<p className="card">Tu rol no tiene acceso a este módulo. <${NavLink} to="">Volver al resumen<//></p>`;
  else view = key === 'ventas' ? html`<${Ventas}/>` : html`<${Crud} key=${key} m=${MODS[key]}/>`;
  return html`<header className="top"><div className="brand"><span className="logo">RP</span><span id="rpa-titulo">Administración</span></div>
    <nav aria-label="Módulos">${NAV.filter(n => n[0] === '' || can(n[0])).map(([k, l]) => html`<${NavLink} key=${k} to=${k} current=${key === k}>${l}<//>`)}</nav>
    <span className="who">${user.nombre} · ${user.rol}</span><${ThemeToggle} t=${tema} toggle=${alternarTema}/>
    <button className="btn sec close" onClick=${close} title="Cerrar el panel y volver a la tienda">Volver a la tienda ×</button></header>
    <main className="page">${view}</main>
    ${user.debeCambiar && html`<${CambiarClave}/>`}`;
}

/**
 * Ventana modal del área administrativa.
 * @param user           cuenta de la tienda ya autenticada (role "admin" = personal del panel)
 * @param initialSection módulo con el que se abre ("" = resumen, "libros", "pedidos"...)
 * @param onClose        cierra la ventana y vuelve a la tienda
 * @param onUserChange   relee la cuenta (tras cambiar la clave temporal)
 */
export default function AdminPanel({ user, initialSection = '', onClose, onUserChange }) {
  const ref = useRef(), [tema, alternarTema] = useTheme();

  // Sesión compartida: el panel no vuelve a pedir usuario ni clave.
  const auth = useMemo(() => {
    const modulos = user?.modulos || [];
    const can = k => modulos.includes('*') || modulos.includes(k);
    return { user: { id: user?.id, nombre: user?.name, rol: user?.rol, modulos, debeCambiar: !!user?.debeCambiar }, can, onUserChange };
  }, [user, onUserChange]);
  const panel = useMemo(() => ({ close: onClose }), [onClose]);

  useEffect(() => { go(initialSection); }, [initialSection]);

  // Ventana modal: bloquea el scroll de la tienda, enfoca el panel y devuelve el foco al cerrar.
  useEffect(() => {
    const prev = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.body.style.overflow = overflow; prev?.focus?.(); };
  }, []);

  if (!user) return null;
  return createPortal(html`<div className="rpa" data-theme=${tema} role="dialog" aria-modal="true" aria-labelledby="rpa-titulo" tabIndex="-1" ref=${ref}>
    <${ToastProvider}><${AuthCtx.Provider} value=${auth}><${PanelCtx.Provider} value=${panel}><${SaleProvider}>
      <${Shell} tema=${tema} alternarTema=${alternarTema}/>
    <//><//><//><//></div>`, document.body);
}
