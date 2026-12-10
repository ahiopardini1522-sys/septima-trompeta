// Pantalla principal — el cielo de la vigilia con el versículo del día
import { datos, sesion, alCambiar, proximasActividades, proximaVigilia, esLider, actividadesDelDia, listo, ayunosVigentes } from '../store.js';
import { estadoAyuno, nombreTipoAyuno } from './ayunos.js';
import { $, $$, esc, icono, fmtFecha, hoyISO, sumarDias, parseISO, fechaHora, DIAS_CORTOS, relativo, compartirTexto, vacio } from '../ui.js';
import { versiculoDelDia, AVISO_RVR } from '../versiculos.js';
import { itemActividad, conectarActividades } from './comun.js';
import { detalleAviso } from './avisos.js';

function cuandoEmpieza(v) {
  const ms = fechaHora(v.fecha, v.horaInicio) - new Date();
  const fin = fechaHora(v.fechaFin || v.fecha, v.horaFin);
  if (ms <= 0) return new Date() < fin ? `En curso ahora, hasta las ${v.horaFin} h` : 'Finalizada';
  if (ms < 86400000) {
    const hs = Math.floor(ms / 3600000), mins = Math.floor((ms % 3600000) / 60000);
    return 'Empieza en ' + (hs ? `${hs} h${mins ? ` ${mins} min` : ""}` : `${Math.max(1, mins)} min`);
  }
  if (v.fecha === sumarDias(hoyISO(), 1)) return `Mañana a las ${v.horaInicio} h`;
  const d = Math.round((parseISO(v.fecha) - parseISO(hoyISO())) / 86400000);
  return `En ${d} días`;
}

// La portada acompaña el momento del día: amanecer, día, atardecer o noche
function momentoDelDia(h) { return h >= 5 && h < 10 ? 'amanecer' : h >= 10 && h < 17 ? 'dia' : h >= 17 && h < 20 ? 'atardecer' : 'noche'; }

export default function vistaInicio(ctx) {
  let pvActual = null;
  const reloj = setInterval(() => {
    const c = document.getElementById('cuenta');
    if (c && pvActual) c.textContent = cuandoEmpieza(pvActual);
  }, 30000);
  const dibujar = () => {
    const p = sesion.perfil;
    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    const hoy = hoyISO();
    const v = versiculoDelDia(datos.versiculos, hoy);
    const pv = proximaVigilia(); pvActual = pv;
    const prox = proximasActividades(5).filter(x => !(x._tipo === 'vigilia' && x.id === pv?.id)).slice(0, 3);
    const avisos = datos.avisos.filter(a => a.importante || a.fijado).slice(0, 3);
    const avisosMostrar = avisos.length ? avisos : datos.avisos.slice(0, 2);
    const turnosPv = pv ? datos.turnos.filter(t => t.vigiliaId === pv.id && t.estado !== 'cancelado') : [];
    const cupo = turnosPv.reduce((s, t) => s + (t.cupo || 1), 0);
    const ocupados = turnosPv.reduce((s, t) => s + Math.min(datos.inscripciones.filter(i => i.turnoId === t.id).length, t.cupo || 1), 0);
    const estoy = pv && datos.inscripciones.some(i => i.vigiliaId === pv.id && i.uid === sesion.usuario?.uid);
    const cargando = !listo('eventos') || !listo('vigilias');

    const d0 = parseISO(hoy); const lunes = sumarDias(hoy, -((d0.getDay() + 6) % 7));
    const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));

    ctx.el.innerHTML = `
      <section class="cielo ${momentoDelDia(h)}">
        <img class="sello" src="img/logo.svg" alt="La Séptima Trompeta">
        <p class="saludo">${saludo},</p>
        <h1 class="nombre-persona">${esc(p.nombre)}</h1>
        <p class="fecha-hoy">${esc(fmtFecha(hoy))}</p>
        <figure class="verso">
          <blockquote>${esc(v.texto)}</blockquote>
          <figcaption>${esc(v.cita)}</figcaption>
          <div><button class="btn-icono" id="compartir-v" aria-label="Compartir el versículo">${icono('compartir')}</button></div>
        </figure>
        ${v.version === 'RVR1960' ? `<small class="derechos">${esc(AVISO_RVR)}</small>` : ''}
      </section>

      ${pv ? `<div class="vigilia-destacada" id="ir-vigilia" role="link" tabindex="0">
          <div class="llama">${icono('vigilia')}</div>
          <div><span class="cuando" id="cuenta">${esc(cuandoEmpieza(pv))}</span>
            <b>${esc(pv.titulo)}</b>
            <span class="det">${esc(fmtFecha(pv.fecha, { corto: true }))}, de ${esc(pv.horaInicio)} a ${esc(pv.horaFin)} h${pv.lugar ? ', ' + esc(pv.lugar) : ''}</span></div>
          <div class="pie">
            ${turnosPv.length ? `<div class="progreso" aria-hidden="true"><i style="width:${cupo ? Math.round(ocupados * 100 / cupo) : 0}%"></i></div>
              <small>${ocupados} de ${cupo} lugares</small>` : '<small>Turnos por publicar</small><span></span>'}
            <span class="btn chico ${estoy ? 'sec' : 'oro'}">${estoy ? 'Ver mi turno' : 'Anotarme'}</span>
          </div></div>`
        : `<div class="vigilia-destacada" style="cursor:default"><div class="llama">${icono('vigilia')}</div>
            <div><b>${cargando ? 'Cargando…' : 'Sin vigilias programadas'}</b><span class="det">${cargando ? '' : 'Cuando se organice una, vas a poder anotarte acá.'}</span></div></div>`}

      ${ayunosVigentes().slice(0, 2).map(a => {
        const est = estadoAyuno(a); const unido = datos.ayunantes.some(x => x.ayunoId === a.id && x.uid === sesion.usuario?.uid);
        const n = datos.ayunantes.filter(x => x.ayunoId === a.id).length;
        return `<a class="item" href="#/ayunos/${esc(a.id)}" style="text-decoration:none;color:inherit;margin:0 4px 18px">
          <div class="acceso"><span class="ic" style="color:#8A5CC2">${icono('ayuno')}</span></div>
          <div class="cuerpo"><span style="font-size:.8rem;font-weight:700;color:${est.clave === 'curso' ? 'var(--verde)' : 'var(--acento)'}">${esc(est.texto)}</span>
            <b>${esc(a.titulo)}</b>
            <div class="meta"><span>${esc(nombreTipoAyuno(a.tipo).replace(/ \(.*\)$/, ''))}</span><span>${n} unido${n === 1 ? '' : 's'}</span></div></div>
          <span class="btn chico ${unido ? 'sec' : 'oro'}">${unido ? 'Ver' : 'Unirme'}</span></a>`;
      }).join('')}

      <nav class="accesos" aria-label="Accesos rápidos">
        <a class="acceso" href="#/oracion/nuevo"><span class="ic">${icono('oracion')}</span>Pedir oración</a>
        <a class="acceso" href="#/reuniones"><span class="ic">${icono('iglesia')}</span>Reuniones</a>
        <a class="acceso" href="#/avisos"><span class="ic">${icono('megafono')}</span>Avisos</a>
        <a class="acceso" href="#/estudios"><span class="ic">${icono('libro')}</span>Estudios</a>
        <a class="acceso" href="#/miembros"><span class="ic">${icono('personas')}</span>Miembros</a>
        <a class="acceso" href="#/vigilias"><span class="ic">${icono('vigilia')}</span>Vigilias</a>
        <a class="acceso" href="#/ayunos"><span class="ic">${icono('ayuno')}</span>Ayunos</a>
        ${esLider() ? `<a class="acceso" href="#/admin"><span class="ic">${icono('escudo')}</span>Administrar</a>`
          : `<a class="acceso" href="#/perfil"><span class="ic">${icono('perfil')}</span>Mi perfil</a>`}
      </nav>

      <div class="seccion-titulo"><h2>Esta semana</h2><a href="#/calendario">Calendario</a></div>
      <div class="franja-semana">${semana.map(d => {
        const n = actividadesDelDia(d).length;
        return `<button class="${d === hoy ? 'hoy' : ''}" data-dia="${d}" aria-label="${esc(fmtFecha(d))}, ${n} actividades"><small>${DIAS_CORTOS[parseISO(d).getDay()]}</small><b>${parseISO(d).getDate()}</b><span class="cal-puntos">${n ? '<i></i>' : ''}${n > 1 ? '<i></i>' : ''}</span></button>`;
      }).join('')}</div>

      <div class="seccion-titulo"><h2>Próximas actividades</h2><a href="#/reuniones">Ver todas</a></div>
      <div class="grupo" id="lista-prox">${prox.length ? prox.map(itemActividad).join('') : (cargando ? '<div class="cargando"></div>' : vacio('No hay actividades programadas.', 'calendario'))}</div>

      <div class="seccion-titulo"><h2>Avisos</h2><a href="#/avisos">Ver todos</a></div>
      <div class="grupo" id="lista-avisos">${avisosMostrar.length ? avisosMostrar.map(a => `
        <div class="item" data-aviso="${esc(a.id)}">
          <div class="acceso"><span class="ic" style="${a.importante ? 'color:var(--rojo)' : ''}">${icono(a.fijado ? 'fijar' : 'megafono')}</span></div>
          <div class="cuerpo"><b>${esc(a.titulo)}</b>
            <div class="meta"><span>${esc(relativo(a.creado))}</span>${a.importante ? '<span class="insignia rojo">Importante</span>' : ''}</div>
          </div></div>`).join('') : vacio('No hay avisos por ahora.', 'megafono')}</div>

      <p class="firma-pie">Unidos en la fe, firmes en Cristo</p>
    `;
    $('#compartir-v', ctx.el).onclick = () => compartirTexto(`«${v.texto}»\n${v.cita} (${v.version})\n\nLa Séptima Trompeta`);
    const iv = $('#ir-vigilia', ctx.el);
    if (iv) { const ir = () => { location.hash = '#/vigilias/' + pv.id; }; iv.onclick = ir; iv.onkeydown = (e) => { if (e.key === 'Enter') ir(); }; }
    $$('[data-dia]', ctx.el).forEach(b => b.onclick = () => { location.hash = '#/calendario/' + b.dataset.dia; });
    $$('[data-aviso]', ctx.el).forEach(el => el.onclick = () => detalleAviso(el.dataset.aviso));
    conectarActividades($('#lista-prox', ctx.el));
  };
  dibujar();
  const off = alCambiar(['eventos', 'vigilias', 'turnos', 'inscripciones', 'avisos', 'versiculos', 'asistencias', 'ayunos', 'ayunantes'], dibujar);
  return () => { off(); clearInterval(reloj); };
}
