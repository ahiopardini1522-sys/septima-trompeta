// Reuniones, cultos y actividades
import { datos, puede, alCambiar, listo } from '../store.js';
import { $, $$, esc, hoyISO, vacio } from '../ui.js';
import { TIPOS_EVENTO, itemActividad, conectarActividades, formularioEvento, detalleEvento } from './comun.js';

export default function vistaReuniones(ctx) {
  let tipo = 'todos';
  let pasadas = false;
  if (puede('eventos')) ctx.fab('mas', 'Nueva actividad', () => formularioEvento());
  const dibujar = () => {
    const hoy = hoyISO();
    let lista = datos.eventos.filter(e => pasadas ? e.fecha < hoy : e.fecha >= hoy);
    if (tipo !== 'todos') lista = lista.filter(e => e.tipo === tipo);
    lista.sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio));
    if (pasadas) lista.reverse();
    ctx.el.innerHTML = `
      <div class="pestanas"><button data-p="0" class="${!pasadas ? 'activo' : ''}">Próximas</button><button data-p="1" class="${pasadas ? 'activo' : ''}">Anteriores</button></div>
      <div class="chips">${[['todos', 'Todas'], ...TIPOS_EVENTO].map(([k, t]) => `<button class="chip ${tipo === k ? 'activo' : ''}" data-tipo="${k}">${esc(t)}</button>`).join('')}</div>
      <div id="lista" class="grupo">${!listo('eventos') ? '<div class="cargando"></div>' : lista.length ? lista.map(e => itemActividad({ ...e, _tipo: 'evento' })).join('') :
        `<div class="tarjeta">${vacio(pasadas ? 'No hay actividades anteriores recientes.' : 'No hay actividades programadas.' + (puede('eventos') ? ' Tocá + para crear una.' : ''), 'iglesia')}</div>`}</div>`;
    $$('[data-p]', ctx.el).forEach(b => b.onclick = () => { pasadas = b.dataset.p === '1'; dibujar(); });
    $$('[data-tipo]', ctx.el).forEach(b => b.onclick = () => { tipo = b.dataset.tipo; dibujar(); });
    conectarActividades($('#lista', ctx.el));
  };
  dibujar();
  if (ctx.params[0]) setTimeout(() => detalleEvento(ctx.params[0]), 50);
  return alCambiar(['eventos', 'asistencias'], dibujar);
}
