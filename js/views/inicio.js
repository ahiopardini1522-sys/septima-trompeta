// Pantalla principal
import { datos, sesion, alCambiar, proximasActividades, proximaVigilia, esLider, actividadesDelDia, listo } from '../store.js';
import { $, $$, esc, icono, fmtFecha, hoyISO, sumarDias, parseISO, DIAS_CORTOS, relativo, compartirTexto, vacio } from '../ui.js';
import { versiculoDelDia, AVISO_RVR } from '../versiculos.js';
import { itemActividad, conectarActividades } from './comun.js';
import { detalleAviso } from './avisos.js';

export default function vistaInicio(ctx) {
  const dibujar = () => {
    const p = sesion.perfil;
    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    const hoy = hoyISO();
    const v = versiculoDelDia(datos.versiculos, hoy);
    const pv = proximaVigilia();
    const prox = proximasActividades(4).filter(x => x._tipo !== 'vigilia' || x.id !== pv?.id).slice(0, 3);
    const avisos = datos.avisos.filter(a => a.importante || a.fijado).slice(0, 3);
    const avisosMostrar = avisos.length ? avisos : datos.avisos.slice(0, 2);
    const turnosPv = pv ? datos.turnos.filter(t => t.vigiliaId === pv.id && t.estado !== 'cancelado') : [];
    const libres = turnosPv.filter(t => datos.inscripciones.filter(i => i.turnoId === t.id).length < (t.cupo || 1)).length;
    const cargando = !listo('eventos') || !listo('vigilias');

    // semana actual (lunes a domingo)
    const d0 = parseISO(hoy); const offset = (d0.getDay() + 6) % 7;
    const lunes = sumarDias(hoy, -offset);
    const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));

    ctx.el.innerHTML = `
      <section class="bienvenida">
        <h1>${saludo}, ${esc(p.nombre)}</h1>
        <p>${esc(fmtFecha(hoy))}. Que la paz de Cristo sea con vos.</p>
      </section>

      <section class="versiculo">
        <div class="etiqueta">Versículo del día</div>
        <blockquote>«${esc(v.texto)}»</blockquote>
        <div class="pie"><cite>${esc(v.cita)} · ${esc(v.version)}</cite>
          <button class="btn-icono" id="compartir-v" aria-label="Compartir versículo">${icono('compartir')}</button></div>
        ${v.version === 'RVR1960' ? `<small>${esc(AVISO_RVR)}</small>` : ''}
      </section>

      <div class="accesos">
        <a class="acceso" href="#/oracion" data-nuevo-pedido><span class="ic">${icono('oracion')}</span>Pedido de oración</a>
        <a class="acceso" href="#/reuniones"><span class="ic">${icono('iglesia')}</span>Reuniones</a>
        <a class="acceso" href="#/avisos"><span class="ic">${icono('megafono')}</span>Avisos</a>
        <a class="acceso" href="#/estudios"><span class="ic">${icono('libro')}</span>Estudios</a>
        <a class="acceso" href="#/vigilias"><span class="ic">${icono('vigilia')}</span>Vigilias</a>
        <a class="acceso" href="#/calendario"><span class="ic">${icono('calendario')}</span>Calendario</a>
        <a class="acceso" href="#/miembros"><span class="ic">${icono('personas')}</span>Miembros</a>
        ${esLider() ? `<a class="acceso" href="#/admin"><span class="ic">${icono('escudo')}</span>Administración</a>`
          : `<a class="acceso" href="#/perfil"><span class="ic">${icono('perfil')}</span>Mi perfil</a>`}
      </div>

      <div class="seccion-titulo"><h2>Próxima vigilia</h2><a href="#/vigilias">Ver todas</a></div>
      ${pv ? `<div class="tarjeta pulsable" id="ir-vigilia" style="border-color:rgba(212,175,55,.5)">
          <div style="display:flex;gap:12px;align-items:center">
            <div class="acceso" style="padding:0;border:0;background:none"><span class="ic" style="width:52px;height:52px">${icono('vigilia')}</span></div>
            <div style="flex:1;min-width:0"><b style="font-size:1.05rem">${esc(pv.titulo)}</b>
              <div class="texto-2" style="font-size:.88rem">${esc(fmtFecha(pv.fecha))} · ${esc(pv.horaInicio)} a ${esc(pv.horaFin)} h</div>
              <div class="texto-2" style="font-size:.88rem">${esc(pv.lugar || '')}</div></div>
          </div>
          <div class="acciones" style="justify-content:space-between;align-items:center">
            <span class="insignia ${libres ? 'oro' : 'verde'}">${turnosPv.length ? (libres ? `${libres} turno${libres > 1 ? 's' : ''} con lugar` : 'Todos los turnos cubiertos') : 'Turnos sin publicar'}</span>
            <span class="btn chico oro">Anotarme ${icono('derecha')}</span>
          </div></div>`
        : (cargando ? '<div class="cargando"></div>' : `<div class="tarjeta">${vacio('No hay vigilias programadas.', 'vigilia')}</div>`)}

      <div class="seccion-titulo"><h2>Esta semana</h2><a href="#/calendario">Calendario</a></div>
      <div class="franja-semana">${semana.map(d => {
        const n = actividadesDelDia(d).length;
        return `<button class="${d === hoy ? 'hoy' : ''}" data-dia="${d}"><small>${DIAS_CORTOS[parseISO(d).getDay()]}</small><b>${parseISO(d).getDate()}</b><span class="cal-puntos">${n ? '<i></i>' : ''}${n > 1 ? '<i></i>' : ''}</span></button>`;
      }).join('')}</div>

      <div class="seccion-titulo"><h2>Próximas actividades</h2><a href="#/reuniones">Ver todas</a></div>
      <div id="lista-prox">${prox.length ? prox.map(itemActividad).join('') : (cargando ? '<div class="cargando"></div>' : `<div class="tarjeta">${vacio('No hay actividades programadas.', 'calendario')}</div>`)}</div>

      <div class="seccion-titulo"><h2>Avisos importantes</h2><a href="#/avisos">Ver todos</a></div>
      <div id="lista-avisos">${avisosMostrar.length ? avisosMostrar.map(a => `
        <div class="item" data-aviso="${esc(a.id)}">
          <div class="acceso" style="padding:0;border:0;background:none"><span class="ic">${icono(a.fijado ? 'fijar' : 'megafono')}</span></div>
          <div class="cuerpo"><b>${esc(a.titulo)}</b>
            <div class="meta"><span>${esc(relativo(a.creado))}</span><span>${esc(a.autorNombre || '')}</span></div>
            ${a.importante ? '<span class="insignia rojo" style="margin-top:4px">Importante</span>' : ''}
          </div></div>`).join('') : `<div class="tarjeta">${vacio('No hay avisos por ahora.', 'megafono')}</div>`}</div>
      <p class="centro texto-2" style="margin-top:24px;font-family:var(--serif);font-style:italic">Unidos en la fe, firmes en Cristo</p>
    `;
    $('#compartir-v', ctx.el).onclick = () => compartirTexto(`«${v.texto}»\n— ${v.cita} (${v.version})\n\nLa Séptima Trompeta`);
    const iv = $('#ir-vigilia', ctx.el); if (iv) iv.onclick = () => { location.hash = '#/vigilias/' + pv.id; };
    $$('[data-dia]', ctx.el).forEach(b => b.onclick = () => { location.hash = '#/calendario/' + b.dataset.dia; });
    $('[data-nuevo-pedido]', ctx.el).onclick = (e) => { e.preventDefault(); location.hash = '#/oracion/nuevo'; };
    $$('[data-aviso]', ctx.el).forEach(el => el.onclick = () => detalleAviso(el.dataset.aviso));
    conectarActividades($('#lista-prox', ctx.el));
  };
  dibujar();
  const off = alCambiar(['eventos', 'vigilias', 'turnos', 'inscripciones', 'avisos', 'versiculos', 'asistencias'], dibujar);
  return off;
}
