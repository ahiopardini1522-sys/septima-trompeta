// Pantalla principal — el cielo de la vigilia con el versículo del día
import { datos, sesion, alCambiar, proximasActividades, proximaVigilia, esLider, actividadesDelDia, listo, ayunosVigentes } from '../store.js';
import { estadoAyuno, nombreTipoAyuno } from './ayunos.js';
import { $, $$, esc, icono, fmtFecha, hoyISO, sumarDias, parseISO, fechaHora, DIAS_CORTOS, relativo, compartirTexto, vacio } from '../ui.js';
import { versiculoDelDia, AVISO_RVR } from '../versiculos.js';
import { itemActividad, conectarActividades } from './comun.js';
import { detalleAviso } from './avisos.js';
import { db } from '../data.js';
import { avatar, abrirExterno, toast } from '../ui.js';

async function saludarCumple(id) {
  const u = datos.usuarios.find(x => x.id === id); if (!u) return;
  const texto = `¡Feliz cumpleaños, ${u.nombre}! 🎂 Que el Señor te bendiga y te guarde, haga resplandecer su rostro sobre ti y tenga de ti misericordia (Números 6:24-25). Con cariño, tus hermanos de La Séptima Trompeta.`;
  const c = datos.contactos.find(x => x.id === id) || await db.get('contactos', id).catch(() => null);
  const tel = (c?.telefono || '').replace(/[^\d]/g, '');
  abrirExterno((tel ? 'https://wa.me/' + tel : 'https://wa.me/') + '?text=' + encodeURIComponent(texto));
  if (!tel) toast('Elegí el contacto en WhatsApp para enviar el saludo');
}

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

      ${(() => {
        const d = datos.devocionales.find(x => x.fecha === hoy);
        const mis = datos.servicios.filter(s => s.uid === sesion.usuario?.uid && s.fecha >= hoy && s.fecha <= sumarDias(hoy, 7)).sort((a, b) => a.fecha.localeCompare(b.fecha));
        return (d ? `<a class="item" href="#/devocional" style="text-decoration:none;color:inherit;margin:0 4px 12px"><div class="acceso"><span class="ic">${icono('libro')}</span></div>
            <div class="cuerpo"><span style="font-size:.8rem;font-weight:700;color:var(--acento)">Devocional de hoy</span><b>${esc(d.titulo)}</b>${d.cita ? `<div class="meta"><span>${esc(d.cita)}</span></div>` : ''}</div></a>` : '')
          + mis.map(s => `<a class="item" href="#/servicios" style="text-decoration:none;color:inherit;margin:0 4px 12px"><div class="acceso"><span class="ic">${icono('lista')}</span></div>
            <div class="cuerpo"><span style="font-size:.8rem;font-weight:700;color:var(--acento)">Tu servicio ${s.fecha === hoy ? 'hoy' : esc(fmtFecha(s.fecha, { corto: true }))}</span><b>${esc(s.rol)}</b><div class="meta"><span>${esc(s.eventoTitulo)}, ${esc(s.hora)} h</span></div></div>
            ${s.estado === 'pendiente' ? '<span class="btn chico oro">Confirmar</span>' : ''}</a>`).join('');
      })()}

      ${(() => {
        const md = (iso) => iso.slice(5);
        const dias = Array.from({ length: 8 }, (_, i) => sumarDias(hoy, i));
        const cumplen = datos.usuarios.filter(u => u.estado === 'activo' && u.cumple && dias.some(d => md(d) === u.cumple))
          .map(u => ({ u, dia: dias.find(d => md(d) === u.cumple) })).sort((a, b) => a.dia.localeCompare(b.dia));
        if (!cumplen.length) return '';
        return `<div class="tarjeta cumple" style="margin:0 4px 18px">
          <div class="tarjeta-titulo"><h3 style="margin:0">Cumpleaños</h3><span style="font-size:1.4rem" aria-hidden="true">🎂</span></div>
          ${cumplen.map(({ u, dia }) => `<div class="item" style="border:0;padding:8px 0;margin:0;background:none" data-cumple="${esc(u.id)}">${avatar(u)}
            <div class="cuerpo"><b>${esc(u.nombre)} ${esc(u.apellido)}</b><div class="meta"><span>${dia === hoy ? '¡Hoy!' : dia === sumarDias(hoy, 1) ? 'Mañana' : esc(fmtFecha(dia, { corto: true }))}</span></div></div>
            ${dia === hoy && u.id !== sesion.usuario?.uid ? '<span class="btn chico oro">Saludar</span>' : ''}</div>`).join('')}
        </div>`;
      })()}

      <nav class="accesos" aria-label="Accesos rápidos">
        <a class="acceso" href="#/oracion/nuevo"><span class="ic">${icono('oracion')}</span>Pedir oración</a>
        <a class="acceso" href="#/reuniones"><span class="ic">${icono('iglesia')}</span>Reuniones</a>
        <a class="acceso" href="#/ayunos"><span class="ic">${icono('ayuno')}</span>Ayunos</a>
        <a class="acceso" href="#/devocional"><span class="ic">${icono('libro')}</span>Devocional</a>
        <a class="acceso" href="#/lectura"><span class="ic">${icono('estrella')}</span>Biblia en un año</a>
        <a class="acceso" href="#/predicaciones"><span class="ic">${icono('iglesia')}</span>Predicaciones</a>
        <a class="acceso" href="#/avisos"><span class="ic">${icono('megafono')}</span>Avisos</a>
        <a class="acceso" href="#/mas"><span class="ic">${icono('grupo')}</span>Más</a>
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
    $('#compartir-v', ctx.el).onclick = () => compartirTexto(`«${v.texto}»\n${v.cita} (${v.version})\n\nLa Séptima Trompeta`, 'Compartir versículo', { etiqueta: 'Versículo del día', cuerpo: '«' + v.texto + '»', cursiva: true, pie: v.cita + ' (' + v.version + ')' });
    const iv = $('#ir-vigilia', ctx.el);
    if (iv) { const ir = () => { location.hash = '#/vigilias/' + pv.id; }; iv.onclick = ir; iv.onkeydown = (e) => { if (e.key === 'Enter') ir(); }; }
    $$('[data-dia]', ctx.el).forEach(b => b.onclick = () => { location.hash = '#/calendario/' + b.dataset.dia; });
    $$('[data-aviso]', ctx.el).forEach(el => el.onclick = () => detalleAviso(el.dataset.aviso));
    $$('[data-cumple]', ctx.el).forEach(el => el.onclick = () => saludarCumple(el.dataset.cumple));
    conectarActividades($('#lista-prox', ctx.el));
  };
  dibujar();
  const off = alCambiar(['eventos', 'vigilias', 'turnos', 'inscripciones', 'avisos', 'versiculos', 'asistencias', 'ayunos', 'ayunantes', 'usuarios', 'devocionales', 'servicios', 'cadena'], dibujar);
  return () => { off(); clearInterval(reloj); };
}
