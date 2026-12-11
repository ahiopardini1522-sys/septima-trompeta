// Pantalla «Más»: todas las secciones de la app, y el modo proyector
import { datos, esLider, puede, proximasActividades, proximaVigilia, ayunosVigentes, alCambiar } from '../store.js';
import { $, $$, esc, icono, fmtFecha, hoyISO, relativo } from '../ui.js';
import { versiculoDelDia } from '../versiculos.js';
import { devocionalDeHoy } from './crecimiento.js';

const SECCIONES = [
  ['Vida de la iglesia', [
    ['reuniones', 'iglesia', 'Reuniones y cultos'], ['vigilias', 'vigilia', 'Vigilias'], ['ayunos', 'ayuno', 'Ayunos'],
    ['servicios', 'lista', 'Servidores'], ['alabanza', 'estrella', 'Alabanza'], ['ministerio', 'grupo', 'Ministerios'],
    ['avisos', 'megafono', 'Avisos'], ['encuestas', 'lista', 'Encuestas'], ['miembros', 'personas', 'Miembros']
  ]],
  ['Crecer en la fe', [
    ['devocional', 'libro', 'Devocional'], ['lectura', 'libro', 'Biblia en un año'], ['memoria', 'estrella', 'Memorizar'],
    ['predicaciones', 'iglesia', 'Predicaciones'], ['estudios', 'libro', 'Estudios'], ['diario', 'candado', 'Mi diario']
  ]],
  ['Oración y cuidado', [
    ['oracion', 'oracion', 'Pedidos de oración'], ['cadena', 'reloj', 'Cadena de oración'], ['citas', 'usuario', 'Pedir visita o cita'],
    ['ayuda', 'corazon', 'Ayuda práctica'], ['ofrendas', 'corazon', 'Ofrendas']
  ]]
];

export default function vistaMas(ctx) {
  const extra = [];
  if (puede('oracion')) extra.push(['visitas', 'personas', 'Visitas y nuevos']);
  if (esLider()) extra.push(['admin', 'escudo', 'Administración']);
  extra.push(['proyector', 'auto', 'Modo proyector']);
  ctx.el.innerHTML = [...SECCIONES, ['Herramientas', extra]].map(([t, items]) => `
    <div class="seccion-titulo" style="margin-top:14px"><h2>${t}</h2></div>
    <nav class="accesos">${items.map(([r, ic, n]) => `<a class="acceso" href="#/${r}"><span class="ic">${icono(ic)}</span>${n}</a>`).join('')}</nav>`).join('');
}

// ======================= Modo proyector =======================
// Para la TV o el proyector del templo: pasa sola entre versículo, devocional, vigilia, ayuno, actividades y avisos.
export function vistaProyector(ctx) {
  const capa = document.createElement('div');
  capa.className = 'proyector-capa proyector';
  capa.innerHTML = `<div class="proyector-diapo"></div><div class="proyector-pie"><img src="img/logo.svg" alt=""><span>La Séptima Trompeta</span><button class="btn sec chico" data-salir>Salir</button></div>`;
  document.body.appendChild(capa);
  try { capa.requestFullscreen?.().catch(() => { }); } catch { }
  let i = 0;
  const diapos = () => {
    const out = [];
    const v = versiculoDelDia(datos.versiculos, hoyISO());
    out.push(`<span class="eti">Versículo del día</span><blockquote>«${esc(v.texto)}»</blockquote><cite>${esc(v.cita)} (${esc(v.version)})</cite>`);
    const d = devocionalDeHoy();
    if (d) out.push(`<span class="eti">Devocional de hoy</span><h1>${esc(d.titulo)}</h1>${d.cita ? `<cite>${esc(d.cita)}</cite>` : ''}`);
    const pv = proximaVigilia();
    if (pv) {
      const ts = datos.turnos.filter(t => t.vigiliaId === pv.id && t.estado !== 'cancelado').sort((a, b) => a.inicio.localeCompare(b.inicio));
      out.push(`<span class="eti">Próxima vigilia</span><h1>${esc(pv.titulo)}</h1><p>${esc(fmtFecha(pv.fecha))}, de ${esc(pv.horaInicio)} a ${esc(pv.horaFin)} h</p>
        ${ts.length ? `<ul>${ts.slice(0, 8).map(t => { const ins = datos.inscripciones.filter(x => x.turnoId === t.id).map(x => x.nombre.split(' ')[0]); return `<li><b>${t.inicio.slice(11)}</b> ${ins.length ? esc(ins.join(', ')) : '<em>libre</em>'}</li>`; }).join('')}</ul>` : ''}`);
    }
    for (const a of ayunosVigentes().slice(0, 1)) out.push(`<span class="eti">Ayuno</span><h1>${esc(a.titulo)}</h1><p>${a.fechaInicio === a.fechaFin ? esc(fmtFecha(a.fechaInicio)) : `Del ${esc(fmtFecha(a.fechaInicio, { corto: true }))} al ${esc(fmtFecha(a.fechaFin, { corto: true }))}`}, de ${esc(a.horaInicio)} a ${esc(a.horaFin)} h</p>`);
    const prox = proximasActividades(5).filter(x => x._tipo === 'evento');
    if (prox.length) out.push(`<span class="eti">Próximas actividades</span><ul>${prox.map(e => `<li><b>${esc(fmtFecha(e.fecha, { corto: true }))}, ${esc(e.horaInicio)} h</b> ${esc(e.titulo)}</li>`).join('')}</ul>`);
    for (const a of datos.avisos.filter(a => a.importante || a.fijado).slice(0, 3)) out.push(`<span class="eti">Aviso</span><h1>${esc(a.titulo)}</h1><p class="pre">${esc(a.cuerpo.slice(0, 280))}</p>`);
    return out;
  };
  const mostrar = () => {
    const ds = diapos(); i = i % ds.length;
    const c = $('.proyector-diapo', capa);
    c.classList.remove('entra'); void c.offsetWidth; c.innerHTML = ds[i]; c.classList.add('entra');
  };
  mostrar();
  const t = setInterval(() => { i++; mostrar(); }, 12000);
  const salir = () => { clearInterval(t); try { document.fullscreenElement && document.exitFullscreen(); } catch { } capa.remove(); if (location.hash.startsWith('#/proyector')) history.length > 1 ? history.back() : (location.hash = '#/mas'); };
  $('[data-salir]', capa).onclick = salir;
  capa.addEventListener('click', (e) => { if (!e.target.closest('[data-salir]')) { i++; mostrar(); } });
  ctx.el.innerHTML = '';
  return () => { clearInterval(t); capa.remove(); };
}
