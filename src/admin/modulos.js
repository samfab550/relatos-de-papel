/* Relatos de Papel · Administración — ventanas específicas y configuración de los módulos (modelo Penpot → CRUD) */
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { html, norm, money, fdate, hoy, kb, csv, upload, go, useToast, useCollection, Modal, Bar, Tag } from './core.js';

/* Selector múltiple/simple (asignar clientes y libros, añadir libros a la venta) */
export function Picker({ title, sub, items, cols, nameKey, filters, ph, selected = [], onSave, onClose, single, label }) {
  const [sel, setSel] = useState(selected), [q, setQ] = useState(''), [fk, setFk] = useState('*'), dq = useDeferredValue(q);
  const rows = useMemo(() => { const t = norm(dq); return items.filter(r => !t || (fk === '*' ? cols.map(c => c[0]) : [fk]).some(k => norm(r[k]).includes(t))); }, [items, dq, fk, cols]);
  const toggle = id => (single ? onSave(id) : setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])));
  return html`<${Modal} title=${title} sub=${sub} onClose=${onClose} size="lg">
    <${Bar} q=${q} setQ=${setQ} fk=${fk} setFk=${setFk} filters=${filters} ph=${ph}/>
    <div className="tw"><table><thead><tr>${cols.map(c => html`<th key=${c[0]}>${c[1]}</th>`)}<th/></tr></thead><tbody>
      ${rows.map(r => html`<tr key=${r.id} onClick=${() => toggle(r.id)}>${cols.map(c => html`<td key=${c[0]}>${c[2] ? c[2](r) : r[c[0]]}</td>`)}
        <td className="act"><button className=${'btn sm ' + (sel.includes(r.id) ? 'pri' : 'sec')}>${single ? 'Añadir' : sel.includes(r.id) ? 'Seleccionado' : 'Seleccionar'}</button></td></tr>`)}
    </tbody></table>${!rows.length && html`<p className="empty muted">Sin resultados</p>`}</div>
    ${!single && html`<div className="chips" style=${{ margin: '16px 0' }}><b>Seleccionados (${sel.length})</b>
      ${sel.map(id => { const r = items.find(x => x.id === id); return r && html`<button key=${id} className="chip on" onClick=${() => toggle(id)}>${r[nameKey]} ×</button>`; })}</div>
      <div className="foot"><button className="btn pri" onClick=${() => onSave(sel)}>${label}</button></div>`}<//>`;
}

/* ───────── Ventanas específicas ───────── */
function PortadaModal({ rec, close, save }) {
  const [url, setUrl] = useState(rec.portada || ''), toast = useToast();
  const guardar = async () => { if (url !== (rec.portada || '')) { try { await save({ ...rec, portada: url.trim() }); toast('Portada actualizada'); } catch (e) { toast(e.message, 'err'); } } };
  return html`<${Modal} title="Portada del libro" sub=${rec.titulo} onClose=${close} size="sm">
    <div className="cover">${url ? html`<img src=${url} alt=${'Portada de ' + rec.titulo} onError=${e => { e.target.style.display = 'none'; }}/>` : 'Carátula'}</div>
    <div className="fld"><label htmlFor="pdir">Dirección</label><input id="pdir" placeholder="Ruta o URL de la imagen" value=${url} onChange=${e => setUrl(e.target.value)} onBlur=${guardar}/></div><//>`;
}
function AdjuntosModal({ rec, close, save }) {
  const toast = useToast(), ref = useRef(), [over, setOver] = useState(false), [busy, setBusy] = useState(false), files = rec.adjuntos || [];
  const add = async list => {
    setBusy(true);
    try { const nuevos = []; for (const f of list) nuevos.push(await upload(f)); await save({ ...rec, adjuntos: [...files, ...nuevos.map(n => ({ nombre: n.nombre, url: n.url, size: n.size }))] }); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return html`<${Modal} title="Archivos adjuntos" sub="Evidencias enviadas con el reclamo." onClose=${close}>
    <div className=${'drop' + (over ? ' on' : '')} onDragOver=${e => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${e => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}>
      <b>Arrastra archivos aquí</b><span className="muted">o</span>
      <input ref=${ref} type="file" hidden multiple accept="image/*,.pdf" onChange=${e => { add([...e.target.files]); e.target.value = ''; }}/>
      <button className="btn tonal sm" onClick=${() => ref.current.click()} disabled=${busy}>${busy ? 'Subiendo…' : 'Seleccionar archivo'}</button></div>
    <div className="files">${files.map((f, i) => html`<div className="fl" key=${f.url}>
      ${/\.pdf$/.test(f.url) ? html`<span className="th">PDF</span>` : html`<img src=${f.url} alt=""/>`}
      <div><a href=${f.url} target="_blank" rel="noopener">${f.nombre}</a><br/><small>${kb(f.size)}</small></div>
      <button className="btn ghost sm" onClick=${() => save({ ...rec, adjuntos: files.filter((_, j) => j !== i) })}>Quitar</button></div>`)}
      ${!files.length && html`<p className="muted">Este reclamo aún no tiene adjuntos.</p>`}</div>
    <div className="foot"><button className="btn pri" onClick=${close}>Listo</button></div><//>`;
}
function AccionesModal({ rec, close, save }) {
  const toast = useToast(), [paso, setPaso] = useState('menu'), cli = useCollection('contactos'), lib = useCollection('libros');
  const guardar = async (campo, ids, msg) => { try { await save({ ...rec, [campo]: ids }); toast(msg); close(); } catch (e) { toast(e.message, 'err'); } };
  if (paso === 'clientes') return html`<${Picker} title="Clientes a aplicar cupón" sub="Selecciona los clientes que podrán usar este cupón." items=${cli.items} nameKey="nombre" cols=${[['codigo', 'Código'], ['nombre', 'Nombre']]} filters=${[['nombre', 'Nombre'], ['codigo', 'Código']]} ph="Buscar por nombre o código" selected=${rec.clientes || []} label="Guardar selección de usuarios" onClose=${close} onSave=${ids => guardar('clientes', ids, 'Clientes asignados al cupón')}/>`;
  if (paso === 'libros') return html`<${Picker} title="Libros a aplicar cupón" sub="Selecciona los títulos que tendrán el descuento." items=${lib.items} nameKey="titulo" cols=${[['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['precio', 'Precio', r => money(r.precio)]]} filters=${[['autor', 'Autor'], ['titulo', 'Título']]} ph="Buscar por título, autor o código" selected=${rec.libros || []} label="Guardar selección de libros" onClose=${close} onSave=${ids => guardar('libros', ids, 'Libros asignados al cupón')}/>`;
  const exportar = () => {
    const c = (rec.clientes || []).map(id => cli.items.find(x => x.id === id)).filter(Boolean).map(x => ['Cliente', x.codigo, x.nombre]);
    const l = (rec.libros || []).map(id => lib.items.find(x => x.id === id)).filter(Boolean).map(x => ['Libro', x.codigo, x.titulo]);
    csv(`cupon-${rec.codigo}.csv`, ['Tipo', 'Código', 'Nombre'], [...c, ...l]); toast('Lista exportada');
  };
  return html`<${Modal} title="Acciones del cupón" sub=${rec.codigo} onClose=${close} size="sm"><div className="menu">
    <button className="btn sec" onClick=${() => setPaso('clientes')}>Asignar Clientes <span>›</span></button>
    <button className="btn sec" onClick=${() => setPaso('libros')}>Asignar Libros <span>›</span></button>
    <button className="btn sec" onClick=${exportar}>Exportar Lista <span>›</span></button></div><//>`;
}
function DetallePedido({ rec, close }) {
  return html`<${Modal} title=${'Pedido ' + rec.id} sub=${rec.cliente + ' · ' + rec.userEmail} onClose=${close}>
    <div className="tw"><table><thead><tr><th>Libro</th><th>Autor</th><th>PVP</th><th>Cant.</th><th>Total</th></tr></thead><tbody>
      ${(rec.lines || []).map(l => html`<tr key=${l.bookId}><td>${l.title}</td><td>${l.author}</td><td>${money(l.unitPrice)}</td><td>${l.quantity}</td><td>${money(l.unitPrice * l.quantity)}</td></tr>`)}
    </tbody></table></div>
    <div className="sum" style=${{ margin: '16px 0 0' }}>
      <div><span className="muted">Subtotal</span><span>${money(rec.subtotal)}</span></div><div><span className="muted">Impuestos (15 %)</span><span>${money(rec.taxes)}</span></div>
      <div className="tot"><span>Total</span><span>${money(rec.total)}</span></div></div>
    <div className="foot"><button className="btn pri" onClick=${close}>Listo</button></div><//>`;
}

/* ───────── Configuración de los módulos ───────── */
export const NAV = [['', 'Resumen'], ['libros', 'Libros'], ['ventas', 'Ventas en tienda'], ['pedidos', 'Pedidos web'], ['contactos', 'Clientes'], ['roles', 'Roles'], ['cupones', 'Cupones'], ['usuarios', 'Usuarios'], ['reclamos', 'Incidencias'], ['resenas', 'Reseñas']];
export const TILES = { libros: ['L', 'Catálogo de la tienda: precios, stock y portadas'], ventas: ['V', 'Ventas en mostrador'], pedidos: ['P', 'Compras hechas en la tienda en línea'], contactos: ['C', 'Clientes y cuentas de la tienda'], roles: ['R', 'Perfiles de acceso'], cupones: ['C', 'Descuentos y promociones'], usuarios: ['U', 'Personal del sistema'], reclamos: ['I', 'Reclamos y reembolsos'], resenas: ['R', 'Moderación de reseñas'] };
const habil = r => (r.habilitado ? html`<${Tag} k="ok">Habilitado<//>` : html`<${Tag} k="bad">Deshabilitado<//>`);
const ESTADO_RES = { recibida: ['wa', 'Recibida'], aprobada: ['ok', 'Aprobada'], 'no aprobada': ['bad', 'No aprobada'] };
const ESTADO_PED = { Pagado: 'wa', Enviado: 'ed', Entregado: 'ok', Cancelado: 'bad' };

export const MODS = {
  libros: {
    col: 'libros', crumb: 'Libros', title: 'Libros', sub: 'Catálogo de la tienda en línea: lo que cambies aquí lo ven los lectores.',
    cols: [['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['precio', 'PVP', r => money(r.precio)], ['stock', 'Stock'], ['activo', 'Tienda', r => (r.activo === false ? html`<${Tag} k="bad">Retirado<//>` : html`<${Tag} k="ok">Visible<//>`)]],
    filters: [['autor', 'Autor'], ['titulo', 'Título'], ['categoria', 'Categoría']], search: ['codigo', 'titulo', 'autor', 'editorial', 'categoria'],
    editTitle: 'Editar libro', saveLabel: 'Modificar', modal: ['Libro', 'Registra o actualiza un título del catálogo.'], blank: { stock: 0, precio: 0, activo: true, idioma: 'es', formato: 'Tapa blanda' },
    btns: [['Ver portada', 'tonal', 'portada']], Modal: PortadaModal,
    del: ['¿Eliminar este libro?', 'Se quitará del catálogo y de la tienda. Si solo quieres ocultarlo, desactiva «Visible en la tienda».'],
    fields: () => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'titulo', l: 'Título', req: 1 },
      { k: 'autor', l: 'Autor', w: 1, req: 1 }, { k: 'editorial', l: 'Editorial', w: 1, req: 1 },
      { k: 'categoria', l: 'Categoría', w: 1 }, { k: 'isbn', l: 'Código ISBN', w: 1 },
      { k: 'precio', l: 'Precio de venta', t: 'number', step: '0.01', w: 1, req: 1 }, { k: 'stock', l: 'Stock', t: 'number', w: 1, req: 1 },
      { k: 'anio', l: 'Año de publicación', t: 'number', w: 1, max: 2100 }, { k: 'paginas', l: 'Páginas', t: 'number', w: 1 },
      { k: 'idioma', l: 'Idioma', t: 'select', w: 1, opts: [['es', 'Español'], ['en', 'Inglés'], ['fr', 'Francés'], ['pt', 'Portugués'], ['it', 'Italiano'], ['de', 'Alemán']] },
      { k: 'formato', l: 'Formato', t: 'select', w: 1, opts: [['Tapa blanda', 'Tapa blanda'], ['Tapa dura', 'Tapa dura'], ['Bolsillo', 'Bolsillo'], ['Digital', 'Digital']] },
      { k: 'fechaEdicion', l: 'Fecha edición', t: 'date', w: 1 }, { k: 'valoracion', l: 'Valoración (0 a 5)', t: 'number', step: '0.1', max: 5, w: 1 },
      { k: 'popularidad', l: 'Popularidad', t: 'number', w: 1 }, { k: 'posicion', l: 'Posición', t: 'number', w: 1 },
      { k: 'resumen', l: 'Resumen', t: 'textarea' }, { k: 'portada', l: 'Imagen de portada', t: 'file', accept: 'image/*' },
      { k: 'activo', l: 'Visible en la tienda', t: 'switch' }]
  },
  pedidos: {
    col: 'pedidos', crumb: 'Pedidos web', title: 'Pedidos de la tienda en línea', sub: 'Compras de los lectores. Cambia su estado a medida que se preparan y envían.',
    cols: [['id', 'Pedido'], ['cliente', 'Cliente'], ['date', 'Fecha', r => fdate(r.date)], ['total', 'Total', r => money(r.total)], ['status', 'Estado', r => html`<${Tag} k=${ESTADO_PED[r.status] || ''}>${r.status}<//>`]],
    filters: Object.keys(ESTADO_PED).map(k => [k, k]), status: (fk, r) => r.status === fk, search: ['id', 'cliente', 'userEmail'],
    editTitle: 'Gestionar pedido', saveLabel: 'Guardar estado', edit: 'Gestionar', noNew: true, noDel: true,
    btns: [['Detalle', 'tonal', 'detalle']], Modal: DetallePedido,
    fields: () => [
      { k: 'id', l: 'Número de pedido', w: 1, ro: 1 }, { k: 'date', l: 'Fecha', w: 1, ro: 1 },
      { k: 'cliente', l: 'Cliente', w: 1, ro: 1 }, { k: 'userEmail', l: 'Correo', w: 1, ro: 1 },
      { k: 'status', l: 'Estado', t: 'select', req: 1, opts: Object.keys(ESTADO_PED).map(k => [k, k]) },
      { k: 'nota', l: 'Nota interna', t: 'textarea' }]
  },
  usuarios: {
    col: 'usuarios', needs: 'roles', crumb: 'Usuarios (personal)', title: 'Usuarios del personal', sub: 'Cuentas con acceso al panel: entran por el mismo login de la tienda y ven «Panel» en el menú.',
    cols: [['codigo', 'Código'], ['nombre', 'Nombre'], ['correo', 'Correo'], ['rol', 'Rol', (r, aux) => (aux.find(x => x.id === r.rolId) || {}).nombre || '—'], ['estado', 'Estado', habil]],
    filters: [['nombre', 'Nombre'], ['rol', 'Rol']], search: ['codigo', 'nombre', 'correo', 'rol'], sv: (r, k, aux) => (k === 'rol' ? (aux.find(x => x.id === r.rolId) || {}).nombre : r[k]),
    editTitle: 'Editar usuario', saveLabel: 'Modificar', modal: ['Usuario', 'Personal con acceso al sistema.'], blank: { habilitado: true },
    del: ['¿Eliminar este usuario?', 'Perderá el acceso al sistema. Esta acción no se puede deshacer.'],
    fields: aux => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Nombre', req: 1 }, { k: 'correo', l: 'Correo de acceso', t: 'email', req: 1 },
      { k: 'clave', l: 'Clave temporal', t: 'password', help: v => (v.id ? 'Déjalo vacío para conservar la clave actual.' : 'El usuario deberá cambiarla en su primer ingreso.') },
      { k: 'rolId', l: 'Rol', t: 'select', req: 1, opts: aux.map(r => [r.id, r.nombre]) }, { k: 'telefono', l: 'Teléfono' },
      { k: 'foto', l: 'Foto', t: 'file', accept: 'image/*' }, { k: 'habilitado', l: 'Habilitado', t: 'switch' }]
  },
  contactos: {
    col: 'contactos', crumb: 'Clientes', title: 'Clientes', sub: 'Clientes de la librería. Los que tienen clave pueden entrar a la tienda en línea.',
    cols: [['codigo', 'Código'], ['nombre', 'Nombre'], ['correo', 'Correo'], ['cuentaWeb', 'Cuenta web', r => (r.cuentaWeb ? html`<${Tag} k="ok">Sí<//>` : html`<${Tag} k="">No<//>`)]],
    filters: [['nombre', 'Nombre'], ['codigo', 'Código']], search: ['codigo', 'nombre', 'correo'],
    editTitle: 'Datos del cliente', saveLabel: 'Guardar', modal: ['Contacto', 'Datos del cliente para ventas y envíos.'], blank: { habilitado: true }, edit: null,
    btns: [['Seleccionar', 'pri', 'pick']], pick: (r, { dispatch }) => { dispatch({ t: 'cliente', c: r }); go('ventas'); },
    del: ['¿Eliminar este contacto?', 'Se quitará de tu lista de clientes y perderá su cuenta de la tienda.'],
    fields: () => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Nombre completo', req: 1 }, { k: 'correo', l: 'Correo', t: 'email', req: 1 },
      { k: 'pais', l: 'País', w: 1 }, { k: 'telefono', l: 'Teléfono', w: 1 }, { k: 'direccion', l: 'Dirección de envío' },
      { k: 'clave', l: 'Clave de la tienda en línea', t: 'password', help: v => (v.cuentaWeb ? 'Déjalo vacío para conservar la clave actual.' : 'Opcional: si la escribes (8 caracteres o más), el cliente podrá iniciar sesión en la tienda.') },
      { k: 'habilitado', l: 'Habilitado', t: 'switch' }, { k: 'empleado', l: 'Es empleado de Relatos de Papel', t: 'check' }]
  },
  roles: {
    col: 'roles', crumb: 'Roles', title: 'Roles', sub: 'Perfiles de acceso asignables al personal.',
    cols: [['codigo', 'Código'], ['nombre', 'Rol']], filters: [['codigo', 'Código'], ['nombre', 'Nombre del rol']], search: ['codigo', 'nombre'],
    editTitle: 'Editar rol', saveLabel: 'Guardar rol', modal: ['Rol', 'Perfil de permisos para el personal.'], blank: { modulos: [] },
    del: ['¿Eliminar este rol?', 'Los usuarios con este rol quedarán sin permisos asignados.'],
    fields: () => [{ k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Rol', req: 1 },
      { k: 'modulos', l: 'Módulos permitidos', t: 'checks', opts: NAV.filter(n => n[0]).map(n => [n[0], n[1]]) }]
  },
  reclamos: {
    col: 'reclamos', crumb: 'Incidencias', title: 'Registro de reclamos', sub: 'Gestiona incidencias, soluciones y reembolsos de pedidos.',
    cols: [['pedido', 'Pedido'], ['cliente', 'Cliente'], ['fecha', 'Fecha', r => fdate(r.fecha)], ['estado', 'Estado', r => (r.resuelto ? html`<${Tag} k="ok">Resuelto<//>` : html`<${Tag} k="wa">Pendiente<//>`)]],
    filters: [['cliente', 'Nombre'], ['pedido', 'Pedido'], ['fecha', 'Fecha']], search: ['pedido', 'cliente', 'fecha'], sv: (r, k) => (k === 'fecha' ? fdate(r.fecha) + ' ' + r.fecha : r[k]),
    editTitle: 'Detalle del reclamo', saveLabel: 'Guardar', modal: ['Reclamo', 'Registra una incidencia de un pedido.'], blank: { fecha: hoy(), adjuntos: [] }, noDel: true,
    btns: [['Adjuntos', 'tonal', 'adjuntos']], Modal: AdjuntosModal,
    fields: () => [
      { k: 'pedido', l: 'Número de pedido', w: 1, req: 1 }, { k: 'fecha', l: 'Fecha de reclamo', t: 'date', w: 1, req: 1 },
      { k: 'cliente', l: 'Cliente', req: 1 }, { k: 'telefono', l: 'Teléfono' }, { k: 'incidencia', l: 'Incidencia', t: 'textarea', req: 1 }, { k: 'solucion', l: 'Solución', t: 'textarea' },
      { k: 'resuelto', l: 'Resuelto', t: 'check' }, { k: 'reembolsar', l: 'Reembolsar', t: 'check' }]
  },
  resenas: {
    col: 'resenas', crumb: 'Reseñas', title: 'Aprobación de reseñas', sub: 'Solo las reseñas aprobadas se muestran en la ficha del libro de la tienda.',
    cols: [['codigo', 'Código'], ['titulo', 'Título'], ['cliente', 'Cliente'], ['fecha', 'Fecha', r => fdate(r.fecha)], ['estado', 'Estado', r => html`<${Tag} k=${(ESTADO_RES[r.estado] || ['', ''])[0]}>${(ESTADO_RES[r.estado] || ['', r.estado])[1]}<//>`]],
    filters: [['recibida', 'Recibidas'], ['aprobada', 'Aprobadas'], ['no aprobada', 'No aprobadas']], status: (fk, r) => r.estado === fk, search: ['codigo', 'titulo', 'autor', 'cliente'],
    editTitle: 'Revisión', saveLabel: 'Guardar', edit: 'Revisar', noNew: true, noDel: true, fill: (r, u) => ({ ...r, revisador: r.revisador || u.nombre }),
    check: v => (v.estado === 'no aprobada' && !String(v.razon || '').trim() ? { razon: 'Indica la razón de la no aprobación' } : v.estado === 'recibida' ? { estado: 'Elige si la reseña se aprueba o no' } : {}),
    fields: () => [
      { k: 'cliente', l: 'Nombre completo', w: 1, ro: 1 }, { k: 'correo', l: 'Correo', w: 1, ro: 1 }, { k: 'codigo', l: 'Código interno', w: 1, ro: 1 }, { k: 'isbn', l: 'Código ISBN', w: 1, ro: 1 },
      { k: 'titulo', l: 'Título', ro: 1 }, { k: 'autor', l: 'Autor', w: 1, ro: 1 }, { k: 'editorial', l: 'Editorial', w: 1, ro: 1 },
      { k: 'valoracion', l: 'Valoración del cliente (estrellas)', w: 1, ro: 1 }, { k: 'fecha', l: 'Fecha', w: 1, ro: 1 }, { k: 'texto', l: 'Reseña del cliente', t: 'textarea', ro: 1 },
      { k: 'estado', l: 'Decisión', t: 'radio', opts: [['aprobada', 'Reseña aprobada'], ['no aprobada', 'Reseña no aprobada']] },
      { k: 'razon', l: 'Razón de no aprobación', t: 'textarea', show: v => v.estado === 'no aprobada' }, { k: 'revisador', l: 'Revisador', ro: 1 }]
  },
  cupones: {
    col: 'cupones', crumb: 'Cupones', title: 'Cupones', sub: 'Crea y administra descuentos para clientes y libros.', side: false, newLabel: 'Crear', exportar: true,
    cols: [['codigo', 'Código'], ['descuento', 'Descuento', r => '- ' + r.descuento + '%'], ['usos', 'Usos'], ['limiteUsuario', 'Límite por usuario'], ['desde', 'Válido desde', r => fdate(r.desde)], ['hasta', 'Válido hasta', r => fdate(r.hasta)]],
    filters: [['activo', 'Activos'], ['vencido', 'Vencidos']], status: (fk, r) => (fk === 'activo' ? r.habilitado && r.hasta >= hoy() : r.hasta < hoy()), search: ['codigo'],
    modal: ['Cupón', 'Define el descuento y sus condiciones de uso.'], blank: { descuento: 0, usos: 1, limiteUsuario: 1, habilitado: true, clientes: [], libros: [] }, noDel: true, edit: 'Modificar', editModal: true,
    btns: [['Acciones', 'tonal', 'acciones']], Modal: AccionesModal,
    check: v => (v.desde && v.hasta && v.desde > v.hasta ? { hasta: 'Debe ser igual o posterior a la fecha inicial' } : {}),
    fields: () => [
      { k: 'codigo', l: 'Código de cupón', req: 1 }, { k: 'descuento', l: 'Descuento (%)', t: 'number', w: 1, req: 1, min: 1, max: 100 }, { k: 'usos', l: 'Cantidad de usos', t: 'number', w: 1, req: 1, min: 1 },
      { k: 'limiteUsuario', l: 'Límite por usuario', t: 'number', w: 1, req: 1, min: 1 }, { k: 'montoMin', l: 'Monto mínimo de compra (USD)', t: 'number', step: '0.01', w: 1, req: 1, show: v => v.porMonto },
      { k: 'desde', l: 'Fecha de validez desde', t: 'date', w: 1, req: 1 }, { k: 'hasta', l: 'Fecha de validez hasta', t: 'date', w: 1, req: 1 },
      { k: 'limTemporada', l: 'Limitar número de usos en temporada', t: 'check' }, { k: 'soloSuscritos', l: 'Sólo a clientes suscritos', t: 'check' }, { k: 'soloNuevos', l: 'Sólo a clientes nuevos', t: 'check' },
      { k: 'porMonto', l: 'Por cantidad comprada (USD)', t: 'check' }, { k: 'habilitado', l: 'Cupón habilitado', t: 'switch' }]
  }
};
