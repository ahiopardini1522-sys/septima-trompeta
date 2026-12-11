// ==========================================================
//  Utilidades de interfaz: íconos, modales, formularios, fechas
// ==========================================================
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Íconos (trazos simples, estilo lineal) ----------
const P = {
  ayuno: '<path d="M12 2v6M9.5 4.5h5"/><ellipse cx="12" cy="15.5" rx="9" ry="4.5"/><ellipse cx="12" cy="15.5" rx="4.5" ry="2"/>',
  inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  calendario: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  vigilia: '<path d="M12 2.5c1.8 2.2 2.6 3.8 2.6 5.2a2.6 2.6 0 0 1-5.2 0c0-1.4.8-3 2.6-5.2z"/><rect x="8.5" y="11" width="7" height="10.5" rx="1.2"/><path d="M6 21.5h12"/>',
  oracion: '<path d="M12 21.5 8.2 17.7a3 3 0 0 1-.9-2.1V8.4a1.6 1.6 0 0 1 3.2 0V13"/><path d="M12 21.5l3.8-3.8a3 3 0 0 0 .9-2.1V8.4a1.6 1.6 0 0 0-3.2 0V13"/><path d="M12 13V4.2a1.4 1.4 0 0 0-2.8 0"/><path d="M12 13V4.2a1.4 1.4 0 0 1 2.8 0"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5"/>',
  campana: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  libro: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V4.5M12 6v8M9 9h6"/>',
  personas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.6"/><path d="M16.5 14.2c2.9.2 5 2.3 5 5.3"/>',
  escudo: '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  megafono: '<path d="M3 10v4h4l7 4.5V5.5L7 10z"/><path d="M18 8.5a5 5 0 0 1 0 7"/>',
  iglesia: '<path d="M12 2v5M10 4h4"/><path d="m5 11 7-4.5 7 4.5"/><path d="M6 10.5V21h12V10.5"/><path d="M10 21v-4.5a2 2 0 0 1 4 0V21"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  editar: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16z"/><path d="m14 6 4 4"/>',
  borrar: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 14h9l1-14"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  derecha: '<path d="m9 5 7 7-7 7"/>',
  izquierda: '<path d="m15 5-7 7 7 7"/>',
  buscar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2 6 6M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  luna: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  auto: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 6.5a5.5 5.5 0 0 0 0 11z" fill="currentColor"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  lugar: '<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
  usuario: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
  salir: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  compartir: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  telefono: '<path d="M5 3.5h4l1.5 4.5-2.5 1.5a11 11 0 0 0 6.5 6.5l1.5-2.5 4.5 1.5v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5.5a2 2 0 0 1 2-2z"/>',
  candado: '<rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  enlace: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  estrella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  fijar: '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
  grupo: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  corazon: '<path d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 2.7c0 6.1-8.5 11.2-8.5 11.2z"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>'
};
export function icono(n, extra = '') {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[n] || ''}</svg>`;
}

// ---------- Avisos breves ----------
export function toast(msg, tipo = 'ok') {
  const r = $('#toast-root'); if (!r) return;
  const t = document.createElement('div');
  t.className = 'toast' + (tipo === 'error' ? ' error' : '');
  t.textContent = msg; r.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, tipo === 'error' ? 4200 : 2600);
}

// ---------- Modales ----------
const pilaModales = [];
export function modal({ titulo = '', cuerpo = '', alMontar, alCerrar } = {}) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true">
    <div class="agarre"></div>
    <div class="modal-cab"><h2>${titulo}</h2><button class="btn-icono" data-cerrar aria-label="Cerrar">${icono('x')}</button></div>
    <div class="modal-cuerpo"></div></div>`;
  const cuerpoEl = $('.modal-cuerpo', fondo);
  if (typeof cuerpo === 'string') cuerpoEl.innerHTML = cuerpo; else cuerpoEl.appendChild(cuerpo);
  $('#modal-root').appendChild(fondo);
  let cerrado = false;
  const cerrar = () => {
    if (cerrado) return; cerrado = true;
    const i = pilaModales.indexOf(cerrar); if (i >= 0) pilaModales.splice(i, 1);
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), 170);
    alCerrar && alCerrar();
  };
  pilaModales.push(cerrar);
  fondo.addEventListener('click', e => { if (e.target === fondo) cerrar(); });
  $('[data-cerrar]', fondo).addEventListener('click', cerrar);
  const api = { el: cuerpoEl, cerrar, raiz: fondo };
  alMontar && alMontar(api);
  return api;
}
export function cerrarModalSuperior() {
  const c = pilaModales[pilaModales.length - 1];
  if (c) { c(); return true; }
  return false;
}
export function cerrarTodosLosModales() { while (pilaModales.length) pilaModales[pilaModales.length - 1](); }

export function confirmar(mensaje, { ok = 'Aceptar', peligro = false, titulo = 'Confirmar' } = {}) {
  return new Promise(res => {
    let resuelto = false;
    const m = modal({
      titulo,
      cuerpo: `<p>${esc(mensaje)}</p><div class="acciones"><button class="btn sec" data-no>Cancelar</button><button class="btn ${peligro ? 'peligro' : ''}" data-si>${esc(ok)}</button></div>`,
      alCerrar: () => { if (!resuelto) res(false); }
    });
    $('[data-no]', m.el).onclick = () => { resuelto = true; res(false); m.cerrar(); };
    $('[data-si]', m.el).onclick = () => { resuelto = true; res(true); m.cerrar(); };
  });
}

// ---------- Formularios genéricos ----------
// campos: [{nombre, etiqueta, tipo, opciones:[[valor, texto]], requerido, ayuda, ph, min, max, paso, fila}]
export function formulario({ titulo, campos, valores = {}, boton = 'Guardar', alEnviar, extraHtml = '', alMontar }) {
  const html = `<form novalidate>
    <div class="error-form oculto"></div>
    ${renderCampos(campos, valores)}
    ${extraHtml}
    <button class="btn oro bloque" type="submit">${esc(boton)}</button>
  </form>`;
  const m = modal({ titulo, cuerpo: html });
  const form = $('form', m.el);
  const errEl = $('.error-form', form);
  alMontar && alMontar(form, m);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.classList.add('oculto');
    const v = leerFormulario(form, campos);
    const faltan = campos.filter(c => c.requerido && c.tipo !== 'checkbox' && (v[c.nombre] === '' || v[c.nombre] == null));
    if (faltan.length) { errEl.textContent = 'Completá: ' + faltan.map(c => c.etiqueta).join(', ') + '.'; errEl.classList.remove('oculto'); return; }
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      await alEnviar(v, form);
      m.cerrar();
    } catch (er) {
      errEl.textContent = er.message || String(er); errEl.classList.remove('oculto');
      errEl.scrollIntoView({ block: 'nearest' });
    } finally { btn.disabled = false; }
  });
  return m;
}

export function renderCampos(campos, valores = {}) {
  let out = ''; let fila = [];
  const flush = () => { if (fila.length) { out += `<div class="fila">${fila.join('')}</div>`; fila = []; } };
  for (const c of campos) {
    const h = renderCampo(c, valores[c.nombre]);
    if (c.fila) fila.push(h); else { flush(); out += h; }
    if (fila.length === 2) flush();
  }
  flush();
  return out;
}

function renderCampo(c, valor) {
  const id = 'c_' + c.nombre;
  const v = valor ?? c.defecto ?? '';
  const req = c.requerido ? ' *' : '';
  const ayuda = c.ayuda ? `<div class="ayuda">${esc(c.ayuda)}</div>` : '';
  if (c.tipo === 'checkbox') {
    return `<div class="campo"><label class="check"><input type="checkbox" name="${c.nombre}" ${v ? 'checked' : ''}> ${esc(c.etiqueta)}</label>${ayuda}</div>`;
  }
  if (c.tipo === 'select') {
    const ops = (c.opciones || []).map(([val, txt]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`).join('');
    return `<div class="campo"><label for="${id}">${esc(c.etiqueta)}${req}</label><select id="${id}" name="${c.nombre}">${ops}</select>${ayuda}</div>`;
  }
  if (c.tipo === 'textarea') {
    return `<div class="campo"><label for="${id}">${esc(c.etiqueta)}${req}</label><textarea id="${id}" name="${c.nombre}" placeholder="${esc(c.ph || '')}" ${c.filas ? `rows="${c.filas}"` : ''}>${esc(v)}</textarea>${ayuda}</div>`;
  }
  const extra = [c.min != null ? `min="${c.min}"` : '', c.max != null ? `max="${c.max}"` : '', c.paso ? `step="${c.paso}"` : '', c.auto ? `autocomplete="${c.auto}"` : ''].join(' ');
  return `<div class="campo"><label for="${id}">${esc(c.etiqueta)}${req}</label><input id="${id}" name="${c.nombre}" type="${c.tipo || 'text'}" value="${esc(v)}" placeholder="${esc(c.ph || '')}" ${extra}>${ayuda}</div>`;
}

export function leerFormulario(form, campos) {
  const v = {};
  for (const c of campos) {
    const el = form.elements[c.nombre]; if (!el) continue;
    if (c.tipo === 'checkbox') v[c.nombre] = el.checked;
    else if (c.tipo === 'number') v[c.nombre] = el.value === '' ? '' : Number(el.value);
    else v[c.nombre] = (el.value || '').trim();
  }
  return v;
}

// ---------- Fechas ----------
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dos = n => String(n).padStart(2, '0');
export const isoDe = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const hoyISO = () => isoDe(new Date());
export function parseISO(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
export function sumarDias(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return isoDe(d); }
export function fechaHora(iso, hora = '00:00') { const d = parseISO(iso); const [h, m] = (hora || '00:00').split(':').map(Number); d.setHours(h || 0, m || 0, 0, 0); return d; }
export function localDT(d) { return `${isoDe(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}`; }
export function parseDT(s) { const [f, h] = String(s).split('T'); return fechaHora(f, h); }
export function fmtFecha(iso, { corto = false, conAnio = false } = {}) {
  if (!iso) return '';
  const d = parseISO(iso);
  if (corto) return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}${conAnio || d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : ''}`;
}
export function fmtHora(h) { return h ? `${h} h` : ''; }
export function fmtDT(s) { const d = parseDT(s); return `${dos(d.getHours())}:${dos(d.getMinutes())}`; }
export function relativo(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'recién';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 7) { const d = Math.floor(s / 86400); return `hace ${d} día${d > 1 ? 's' : ''}`; }
  const d = new Date(ts); return `${d.getDate()} de ${MESES[d.getMonth()]}`;
}
export function cajaFecha(iso) {
  const d = parseISO(iso);
  return `<div class="fecha-caja"><span class="d">${d.getDate()}</span><span class="m">${MESES[d.getMonth()].slice(0, 3)}</span></div>`;
}

export function iniciales(nombre = '', apellido = '') {
  return ((nombre[0] || '') + (apellido[0] || '')).toUpperCase() || '?';
}
export function avatar(u, clase = '') {
  if (!u) return `<div class="avatar ${clase}">?</div>`;
  if (u.foto) return `<div class="avatar ${clase}"><img src="${esc(u.foto)}" alt=""></div>`;
  return `<div class="avatar ${clase}">${esc(iniciales(u.nombre, u.apellido))}</div>`;
}

export function vacio(texto, ic = 'lista') {
  return `<div class="vacio">${icono(ic)}${esc(texto)}</div>`;
}

// Reduce una foto a un cuadrado pequeño (para no gastar espacio en la base de datos)
export function comprimirImagen(archivo, lado = 256, calidad = 0.75) {
  return new Promise((res, rej) => {
    const lector = new FileReader();
    lector.onerror = () => rej(new Error('No se pudo leer la imagen.'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = lado; c.height = lado;
        const ctx = c.getContext('2d');
        const m = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, lado, lado);
        res(c.toDataURL('image/jpeg', calidad));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

export function abrirExterno(url) {
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; }
  catch {
    const t = document.createElement('textarea'); t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); return ok;
  }
}

export function compartirTexto(texto, titulo = 'Compartir', imagen = null) {
  const m = modal({
    titulo,
    cuerpo: `<div class="tarjeta" style="max-height:30vh;overflow:auto"><p class="pre" style="margin:0;font-size:.92rem">${esc(texto)}</p></div>
      <div class="menu-lista">
        <button data-c="wa"><span style="color:#25D366;display:inline-flex">${iconoWhatsApp}</span> Enviar por WhatsApp</button>
        ${imagen ? `<button data-c="img">${icono('camara')} Crear imagen para estados</button>` : ''}
        ${navigator.share ? `<button data-c="otras">${icono('compartir')} Otras aplicaciones</button>` : ''}
        <button data-c="copiar">${icono('copiar')} Copiar texto</button>
      </div>`
  });
  $('[data-c="wa"]', m.el).onclick = () => { abrirExterno('https://wa.me/?text=' + encodeURIComponent(texto)); m.cerrar(); };
  const im = $('[data-c="img"]', m.el);
  if (im) im.onclick = () => { m.cerrar(); import('./imagen.js').then(x => x.compartirImagen(imagen)); };
  const o = $('[data-c="otras"]', m.el);
  if (o) o.onclick = async () => { try { await navigator.share({ text: texto }); m.cerrar(); } catch { } };
  $('[data-c="copiar"]', m.el).onclick = async () => { toast(await copiar(texto) ? 'Texto copiado' : 'No se pudo copiar', 'ok'); m.cerrar(); };
}

const iconoWhatsApp = '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>';

// Abre Google Calendar (app o web) con la actividad ya cargada
export function agendarEnCalendario({ titulo, fecha, horaInicio, fechaFin, horaFin, lugar, descripcion }) {
  const f = (iso, h) => iso.replace(/-/g, '') + 'T' + (h || '00:00').replace(':', '') + '00';
  let fin = horaFin ? f(fechaFin || fecha, horaFin) : null;
  if (!fin) { const d = fechaHora(fecha, horaInicio); d.setHours(d.getHours() + 2); fin = f(isoDe(d), `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`); }
  if (horaFin && !fechaFin && horaFin <= horaInicio) fin = f(sumarDias(fecha, 1), horaFin);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: titulo, dates: `${f(fecha, horaInicio)}/${fin}`, location: lugar || '', details: (descripcion ? descripcion + '\n\n' : '') + 'La Séptima Trompeta', ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Argentina/Buenos_Aires' });
  abrirExterno('https://calendar.google.com/calendar/render?' + p.toString());
}
