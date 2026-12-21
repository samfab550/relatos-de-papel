/* Relatos de Papel · Administración — núcleo: utilidades, API, contextos, router y componentes base.
   Escrito con htm (plantillas HTML que se convierten en React.createElement), como la app original. */
import { createContext, createElement, useCallback, useContext, useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import htm from 'htm';
import { api as apiBase } from '../api/client.js';

export const html = htm.bind(createElement);

/* ───────── Utilidades ───────── */
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const money = n => '$ ' + Number(n || 0).toFixed(2);
export const fdate = s => (s ? String(s).slice(0, 10).split('-').reverse().join('/') : '');
export const hoy = () => new Date().toISOString().slice(0, 10);
export const kb = n => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
export const csv = (name, head, rows) => {
  const q = v => { let s = String(v ?? ''); if (/^[=+@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ───────── Capa de API: el mismo cliente y el mismo token que la tienda ───────── */
export const api = apiBase;
export const upload = f => new Promise((ok, ko) => {
  const r = new FileReader();
  r.onload = () => api('/upload', { method: 'POST', body: { nombre: f.name, data: r.result } }).then(x => ok({ ...x, nombre: f.name }), ko);
  r.onerror = () => ko(new Error('No se pudo leer el archivo'));
  r.readAsDataURL(f);
});

/* ───────── Router interno del panel (sin tocar la URL de la tienda) ───────── */
let ruta = '';
const oyentes = new Set();
const subscribe = cb => { oyentes.add(cb); return () => oyentes.delete(cb); };
export const go = p => { ruta = p; oyentes.forEach(cb => cb()); };
export const useRoute = () => useSyncExternalStore(subscribe, () => ruta);
// Enlace interno: <a> accesible que cambia de sección sin recargar
export const NavLink = ({ to, className, current, children }) => html`<a href=${'#admin/' + to} className=${className} aria-current=${current ? 'page' : undefined}
  onClick=${e => { e.preventDefault(); go(to); }}>${children}</a>`;

/* ───────── Contextos y hooks propios ───────── */
export const AuthCtx = createContext(), ToastCtx = createContext(), SaleCtx = createContext(), PanelCtx = createContext();
export const useAuth = () => useContext(AuthCtx), useToast = () => useContext(ToastCtx), usePanel = () => useContext(PanelCtx);

// Tema claro/oscuro del panel, persistente
export function useTheme() {
  const [t, setT] = useState(() => { try { return localStorage.getItem('rp-tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch { return 'light'; } });
  useEffect(() => { try { localStorage.setItem('rp-tema', t); } catch { /* sin almacenamiento */ } }, [t]);
  return [t, useCallback(() => setT(x => (x === 'dark' ? 'light' : 'dark')), [])];
}

// Colección REST: carga, guarda y elimina (useState + useEffect + useCallback)
export function useCollection(name) {
  const [items, setItems] = useState([]), [loading, setLoading] = useState(!!name), toast = useToast();
  const load = useCallback(async () => {
    if (!name) return;
    try { setItems(await api('/' + name)); } catch (e) { toast(e.message, 'err'); } finally { setLoading(false); }
  }, [name, toast]);
  useEffect(() => { load(); }, [load]);
  const save = useCallback(async rec => { const r = rec.id ? await api(`/${name}/${rec.id}`, { method: 'PUT', body: rec }) : await api('/' + name, { method: 'POST', body: rec }); await load(); return r; }, [name, load]);
  const remove = useCallback(async id => { await api(`/${name}/${id}`, { method: 'DELETE' }); await load(); }, [name, load]);
  return { items, loading, save, remove, reload: load };
}

/* ───────── Proveedores ───────── */
export function ToastProvider({ children }) {
  const [list, dispatch] = useReducer((s, a) => (a.t === 'add' ? [...s, a.x] : s.filter(x => x.id !== a.id)), []);
  const push = useCallback((msg, kind = 'ok') => { const id = Math.random(); dispatch({ t: 'add', x: { id, msg, kind } }); setTimeout(() => dispatch({ t: 'del', id }), 4200); }, []);
  return html`<${ToastCtx.Provider} value=${push}>${children}<div className="toasts" role="status" aria-live="polite">${list.map(x => html`<div key=${x.id} className=${'toast ' + x.kind}>${x.msg}</div>`)}</div><//>`;
}
const saleInit = { cliente: null, ci: '0000000000', lineas: [] };
function saleReducer(s, a) {
  switch (a.t) {
    case 'cliente': return { ...s, cliente: a.c };
    case 'ci': return { ...s, ci: a.v };
    case 'add': return s.lineas.some(l => l.id === a.id) ? { ...s, lineas: s.lineas.map(l => (l.id === a.id ? { ...l, cant: l.cant + 1 } : l)) } : { ...s, lineas: [...s.lineas, { id: a.id, cant: 1 }] };
    case 'cant': return { ...s, lineas: s.lineas.map(l => (l.id === a.id ? { ...l, cant: a.v } : l)) };
    case 'del': return { ...s, lineas: s.lineas.filter(l => l.id !== a.id) };
    case 'reset': return saleInit;
    default: return s;
  }
}
export function SaleProvider({ children }) {
  const value = useReducer(saleReducer, saleInit);
  return html`<${SaleCtx.Provider} value=${value}>${children}<//>`;
}

/* ───────── Componentes base ───────── */
export const ThemeToggle = ({ t, toggle }) => html`<button className="btn sec icon" onClick=${toggle} aria-label=${t === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title=${t === 'dark' ? 'Modo claro' : 'Modo oscuro'}>${t === 'dark' ? '☀' : '☾'}</button>`;

export function Modal({ title, sub, onClose, size = '', children }) {
  const ref = useRef(), id = useId(), close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const prev = document.activeElement, el = ref.current;
    (el.querySelector('input:not([type=hidden]),select,textarea,.btn.pri') || el).focus();
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('input,select,textarea,button,a[href]')].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); prev?.focus?.(); };
  }, []);
  return html`<div className="overlay" onMouseDown=${e => e.target === e.currentTarget && onClose()}>
    <div className=${'modal ' + size} role="dialog" aria-modal="true" aria-labelledby=${id} ref=${ref} tabIndex="-1">
      <header><div><h2 id=${id}>${title}</h2>${sub && html`<p className="muted">${sub}</p>`}</div><button type="button" className="btn ghost sm" onClick=${onClose}>Cerrar ×</button></header>
      ${children}
    </div></div>`;
}
export const Confirm = ({ title, text, yes = 'Sí, eliminar', no = 'No, cancelar', onYes, onNo }) => html`
  <${Modal} title=${title} onClose=${onNo} size="sm"><p className="muted">${text}</p>
  <div className="foot"><button className="btn sec" onClick=${onNo}>${no}</button><button className="btn pri" onClick=${onYes}>${yes}</button></div><//>`;

function FileInput({ id, value, onChange, accept }) {
  const ref = useRef(), [busy, setBusy] = useState(false), toast = useToast();
  const pick = async e => { const f = e.target.files[0]; if (!f) return; setBusy(true); try { onChange((await upload(f)).url); } catch (x) { toast(x.message, 'err'); } finally { setBusy(false); e.target.value = ''; } };
  return html`<div className="file"><input ref=${ref} id=${id} type="file" hidden accept=${accept} onChange=${pick}/>
    <button type="button" className="btn tonal sm" onClick=${() => ref.current.click()} disabled=${busy}>Seleccionar archivo</button>
    <span className="muted">${busy ? 'Subiendo…' : value ? value.split('/').pop() : 'Sin archivos seleccionados'}</span></div>`;
}
const validate = (fs, v) => {
  const e = {};
  fs.forEach(f => {
    if (f.show && !f.show(v) || f.ro) return;
    const x = v[f.k];
    if (f.req && (x === undefined || x === null || x === '')) e[f.k] = 'Campo obligatorio';
    else if (x !== undefined && x !== null && x !== '') {
      if (f.t === 'email' && !/^\S+@\S+\.\S+$/.test(x)) e[f.k] = 'Escribe un correo válido';
      if (f.t === 'number' && (isNaN(x) || +x < (f.min ?? 0) || (f.max != null && +x > f.max))) e[f.k] = `Debe ser un número entre ${f.min ?? 0} y ${f.max ?? '∞'}`;
    }
  });
  return e;
};
function Field({ f, v, set, err }) {
  const id = useId(), val = v[f.k] ?? (f.t === 'check' || f.t === 'switch' ? false : f.t === 'checks' ? [] : ''), dis = !!f.ro;
  const on = e => set(f.k, f.t === 'number' && e.target.value !== '' ? e.target.valueAsNumber : e.target.value);
  let c;
  if (f.t === 'switch') return html`<div className="fld"><label className="sw"><input type="checkbox" role="switch" checked=${val} onChange=${e => set(f.k, e.target.checked)}/><i/>${f.l}</label></div>`;
  if (f.t === 'check') return html`<div className="fld"><label className="opt"><input type="checkbox" checked=${val} onChange=${e => set(f.k, e.target.checked)}/>${f.l}</label></div>`;
  if (f.t === 'textarea') c = html`<textarea id=${id} value=${val} disabled=${dis} onChange=${on}/>`;
  else if (f.t === 'select') c = html`<select id=${id} value=${val} disabled=${dis} onChange=${on}><option value="">Seleccionar…</option>${f.opts.map(o => html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>`)}</select>`;
  else if (f.t === 'file') c = html`<${FileInput} id=${id} value=${val} accept=${f.accept} onChange=${u => set(f.k, u)}/>`;
  else if (f.t === 'radio') c = html`<div className="group row" role="radiogroup">${f.opts.map(o => html`<label key=${o[0]} className="opt"><input type="radio" name=${f.k} checked=${val === o[0]} onChange=${() => set(f.k, o[0])}/>${o[1]}</label>`)}</div>`;
  else if (f.t === 'checks') c = html`<div className="group">${f.opts.map(o => html`<label key=${o[0]} className="opt"><input type="checkbox" checked=${val.includes(o[0])} onChange=${e => set(f.k, e.target.checked ? [...val, o[0]] : val.filter(x => x !== o[0]))}/>${o[1]}</label>`)}</div>`;
  else c = html`<input id=${id} type=${f.t || 'text'} step=${f.step} min=${f.t === 'number' ? f.min ?? 0 : undefined} max=${f.t === 'number' ? f.max : undefined} value=${val} disabled=${dis} autoComplete=${f.t === 'password' ? 'new-password' : 'off'} onChange=${on}/>`;
  const help = typeof f.help === 'function' ? f.help(v) : f.help;
  return html`<div className=${'fld' + (f.w === 1 ? ' half' : '')}>
    ${f.t === 'radio' || f.t === 'checks' ? html`<span className="lbl">${f.l}</span>` : html`<label htmlFor=${id}>${f.l}${f.req ? ' *' : ''}</label>`}
    ${c}${help && html`<small>${help}</small>`}${err && html`<small className="err" role="alert">${err}</small>`}</div>`;
}
export function Form({ fields, init, onSubmit, label, check }) {
  const [v, setV] = useState(init), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [prevInit, setPrevInit] = useState(init);
  if (init !== prevInit) { setPrevInit(init); setV(init); setErr({}); } // otro registro seleccionado
  const set = useCallback((k, x) => setV(p => ({ ...p, [k]: x })), []);
  const submit = async e => {
    e.preventDefault();
    const er = { ...validate(fields, v), ...(check ? check(v) : {}) };
    setErr(er); if (Object.keys(er).length) return;
    setBusy(true); try { await onSubmit(v); } catch (x) { setErr({ _: x.message }); } finally { setBusy(false); }
  };
  return html`<form onSubmit=${submit} noValidate className="grid">
    ${fields.filter(f => !f.show || f.show(v)).map(f => html`<${Field} key=${f.k} f=${f} v=${v} set=${set} err=${err[f.k]}/>`)}
    ${err._ && html`<p className="err" role="alert">${err._}</p>`}
    <div className="fld"><button className="btn pri full" disabled=${busy}>${busy ? 'Guardando…' : label}</button></div></form>`;
}
export const Bar = ({ q, setQ, fk, setFk, filters, ph }) => html`<div className="bar">
  <label className="search"><span className="sr">Buscar</span><input type="search" placeholder=${ph || 'Buscar…'} value=${q} onChange=${e => setQ(e.target.value)}/></label>
  <div className="chips" role="group" aria-label="Filtrar por">${[['*', 'Todo'], ...filters].map(([k, l]) => html`<button key=${k} type="button" aria-pressed=${fk === k} className=${'chip' + (fk === k ? ' on' : '')} onClick=${() => setFk(k)}>${l}</button>`)}</div></div>`;
export const Head = ({ crumb, title, sub, children }) => html`<div>
  <div className="crumbs"><${NavLink} to="">Administración<//><span aria-hidden="true">/</span><b>${crumb}</b></div>
  <div className="head"><div><h1>${title}</h1><p className="muted">${sub}</p></div>
  <div className="acts">${children}<button className="btn sec" onClick=${() => go('')}>Cerrar ×</button></div></div></div>`;
export const Tag = ({ k, children }) => html`<span className=${'tag ' + k}>${children}</span>`;
