// Centro de notificaciones
import { $, $$, esc, icono, relativo, vacio, fmtFecha, isoDe } from '../ui.js';
import { historial, marcarLeidas, limpiarHistorial, alCambiarHistorial, recordatoriosPendientes } from '../notificaciones.js';
import { alCambiar } from '../store.js';

export default function vistaNotificaciones(ctx) {
  const dibujar = () => {
    const h = historial();
    const prox = recordatoriosPendientes().slice(0, 5);
    ctx.el.innerHTML = `
      ${prox.length ? `<div class="seccion-titulo" style="margin-top:0"><h2>Próximos recordatorios</h2></div>
        ${prox.map(r => `<a class="item" href="${esc(r.ruta)}" style="text-decoration:none;color:inherit"><div class="acceso" style="padding:0;border:0;background:none"><span class="ic">${icono('reloj')}</span></div>
          <div class="cuerpo"><b>${esc(r.titulo)}</b><div class="meta"><span>Te avisaremos el ${esc(fmtFecha(isoDe(r.at), { corto: true }))} a las ${String(r.at.getHours()).padStart(2, '0')}:${String(r.at.getMinutes()).padStart(2, '0')}</span></div></div></a>`).join('')}` : ''}
      <div class="seccion-titulo"><h2>Recibidas</h2>${h.length ? '<button class="link" id="limpiar">Borrar todas</button>' : ''}</div>
      ${h.length ? h.map(n => `<a class="item" href="${esc(n.ruta || '#/inicio')}" style="text-decoration:none;color:inherit;${n.leida ? '' : 'border-color:var(--dorado)'}">
          <div class="acceso" style="padding:0;border:0;background:none"><span class="ic">${icono('campana')}</span></div>
          <div class="cuerpo"><b>${esc(n.titulo)}</b><div class="texto-2" style="font-size:.88rem">${esc(n.cuerpo)}</div>
          <div class="meta"><span>${esc(relativo(n.ts))}</span></div></div></a>`).join('')
        : `<div class="tarjeta">${vacio('No tenés notificaciones.', 'campana')}</div>`}`;
    const l = $('#limpiar', ctx.el); if (l) l.onclick = () => limpiarHistorial();
  };
  dibujar();
  setTimeout(marcarLeidas, 1200);
  const a = alCambiarHistorial(dibujar);
  const b = alCambiar(['eventos', 'vigilias', 'turnos', 'inscripciones'], dibujar);
  return () => { a(); b(); };
}
