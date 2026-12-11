// Piezas compartidas: actividades (reuniones/cultos), asistencia, listas
import { db, mensajeError } from '../data.js';
import { datos, sesion, uid, puede, esAdmin, esLider, miNombre, nombreCompleto, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, fmtFecha, cajaFecha, hoyISO, compartirTexto, agendarEnCalendario } from '../ui.js';
import { notificar } from '../notificaciones.js';

export const TIPOS_EVENTO = [
  ['culto', 'Culto general'],
  ['oracion', 'Reunión de oración'],
  ['estudio', 'Estudio bíblico'],
  ['lideres', 'Reunión de líderes'],
  ['especial', 'Encuentro especial'],
  ['campana', 'Campaña evangelística'],
  ['jovenes', 'Actividad juvenil'],
  ['otro', 'Otra actividad']
];
export const nombreTipo = (t) => (TIPOS_EVENTO.find(x => x[0] === t) || [, 'Actividad'])[1];

export function opcionesMiembros(vacio = 'Sin asignar') {
  const act = datos.usuarios.filter(u => u.estado === 'activo')
    .sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b)));
  return [['', vacio], ...act.map(u => [u.id, nombreCompleto(u) + (u.funcion ? ` (${u.funcion})` : '')])];
}

export function itemAyuno(a) {
  const unido = datos.ayunantes.some(x => x.ayunoId === a.id && x.uid === uid());
  const n = datos.ayunantes.filter(x => x.ayunoId === a.id).length;
  const varios = a.fechaFin !== a.fechaInicio;
  return `<div class="item" data-abrir="ayuno" data-id="${esc(a.id)}">
    ${cajaFecha(a.fechaInicio)}
    <div class="cuerpo">
      <b>${esc(a.titulo)}</b>
      <div class="meta">
        <span>${icono('reloj')}${varios ? `hasta el ${esc(fmtFecha(a.fechaFin, { corto: true }))}` : `${esc(a.horaInicio)}–${esc(a.horaFin)} h`}</span>
        <span>${icono('personas')}${n} unido${n === 1 ? '' : 's'}</span>
      </div>
      <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
        <span class="insignia" style="background:color-mix(in srgb,#8A5CC2 16%,transparent);color:#8A5CC2">Ayuno</span>
        ${a.estado === 'cancelado' ? '<span class="insignia rojo">Cancelado</span>' : ''}
        ${unido ? '<span class="insignia verde">Me uní</span>' : ''}
      </div>
    </div>
  </div>`;
}

export function itemActividad(x) {
  if (x._tipo === 'ayuno') return itemAyuno(x);
  const esV = x._tipo === 'vigilia';
  const cancel = x.estado === 'cancelado' || x.estado === 'cancelada';
  const resp = x.responsableNombre || '';
  return `<div class="item" data-abrir="${esV ? 'vigilia' : 'evento'}" data-id="${esc(x.id)}">
    ${cajaFecha(x.fecha)}
    <div class="cuerpo">
      <b>${esc(x.titulo)}</b>
      <div class="meta">
        <span>${icono('reloj')}${esc(x.horaInicio || '')}${x.horaFin ? '–' + esc(x.horaFin) : ''} h</span>
        ${x.lugar ? `<span>${icono('lugar')}${esc(x.lugar)}</span>` : ''}
        ${resp ? `<span>${icono('usuario')}${esc(resp)}</span>` : ''}
      </div>
      <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
        <span class="insignia ${esV ? 'azul' : 'oro'}">${esV ? 'Vigilia' : esc(nombreTipo(x.tipo))}</span>
        ${cancel ? '<span class="insignia rojo">Cancelada</span>' : ''}
        ${!esV && miAsistencia(x.id) === 'si' ? '<span class="insignia verde">Asistiré</span>' : ''}
      </div>
    </div>
  </div>`;
}

// Conecta los clics de una lista de actividades
export function conectarActividades(raiz) {
  $$('[data-abrir]', raiz).forEach(el => el.addEventListener('click', () => {
    if (el.dataset.abrir === 'vigilia') location.hash = '#/vigilias/' + el.dataset.id;
    else if (el.dataset.abrir === 'ayuno') location.hash = '#/ayunos/' + el.dataset.id;
    else detalleEvento(el.dataset.id);
  }));
}

export const miAsistencia = (eventoId) => datos.asistencias.find(a => a.eventoId === eventoId && a.uid === uid())?.estado || null;

export function puedeEditarEvento(e) { return esAdmin() || (puede('eventos') && e.creadoPor === uid()); }

export function formularioEvento(e = null, fechaInicial = null) {
  const nuevo = !e;
  const v = e || { tipo: 'culto', fecha: fechaInicial || hoyISO(), horaInicio: '19:00', horaFin: '21:00' };
  formulario({
    titulo: nuevo ? 'Nueva actividad' : 'Editar actividad',
    campos: [
      { nombre: 'tipo', etiqueta: 'Tipo de actividad', tipo: 'select', opciones: TIPOS_EVENTO, requerido: true },
      { nombre: 'titulo', etiqueta: 'Título', requerido: true, ph: 'Ej.: Culto de adoración' },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
      { nombre: 'horaInicio', etiqueta: 'Hora de inicio', tipo: 'time', requerido: true, fila: true },
      { nombre: 'horaFin', etiqueta: 'Hora de fin', tipo: 'time', fila: true },
      { nombre: 'lugar', etiqueta: 'Lugar', requerido: true, ph: 'Ej.: Templo central' },
      { nombre: 'responsableId', etiqueta: 'Responsable', tipo: 'select', opciones: opcionesMiembros() },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
      { nombre: 'ministerioId', etiqueta: 'Ministerio o grupo (opcional)', tipo: 'select', opciones: [['', 'Toda la iglesia'], ...datos.ministerios.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map(x => [x.id, x.nombre])], ayuda: 'Aparece también en el espacio de ese ministerio.' },
      { nombre: 'inscripcion', etiqueta: 'Requiere inscripción (retiros, campamentos, congresos)', tipo: 'checkbox' },
      { nombre: 'cupo', etiqueta: 'Cupo máximo (vacío = sin límite)', tipo: 'number', min: 1 },
      { nombre: 'requisitos', etiqueta: 'Requisitos o qué llevar', tipo: 'textarea', filas: 3, ph: 'Ej.: Autorización de los padres para menores, bolsa de dormir…' }
    ],
    valores: v,
    boton: nuevo ? 'Crear actividad' : 'Guardar cambios',
    alEnviar: async (d) => {
      if (d.horaFin && d.horaFin <= d.horaInicio) throw new Error('La hora de fin debe ser posterior a la de inicio.');
      const r = usuarioPorId(d.responsableId);
      const datosEv = { ...d, responsableNombre: r ? nombreCompleto(r) : '' };
      try {
        if (nuevo) {
          await db.add('eventos', { ...datosEv, estado: 'activo', creadoPor: uid(), autorNombre: miNombre(), creado: Date.now(), actualizado: Date.now() });
          toast('Actividad creada');
        } else {
          await db.update('eventos', e.id, { ...datosEv, actualizado: Date.now() });
          // mantener la fecha en las confirmaciones
          if (d.fecha !== e.fecha) {
            const as = datos.asistencias.filter(a => a.eventoId === e.id);
            if (as.length) await db.batch(as.map(a => ({ op: 'update', col: 'asistencias', id: a.id, data: { fecha: d.fecha } }))).catch(() => { });
          }
          toast('Cambios guardados');
        }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

// Otros módulos agregan secciones al detalle de una actividad
// { claves: ['coleccion'], html: (e) => string, conectar: (raiz, e, modal) => void }
export const seccionesEvento = [];

export function detalleEvento(id) {
  let m = null;
  const dibujar = () => {
    const e = datos.eventos.find(x => x.id === id);
    if (!m) return;
    if (!e) { m.el.innerHTML = listo('eventos') ? '<p class="texto-2">Esta actividad ya no existe.</p>' : '<div class="cargando"></div>'; return; }
    const mia = miAsistencia(id);
    const as = datos.asistencias.filter(a => a.eventoId === id);
    const cuenta = (s) => as.filter(a => a.estado === s);
    const pasada = e.fecha < hoyISO();
    const cancel = e.estado === 'cancelado';
    m.el.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px">${cajaFecha(e.fecha)}
        <div><span class="insignia oro">${esc(nombreTipo(e.tipo))}</span>${cancel ? ' <span class="insignia rojo">Cancelada</span>' : ''}
        <h2 style="margin:6px 0 0">${esc(e.titulo)}</h2></div></div>
      <div class="tarjeta">
        <div class="item" style="margin:0;border:0;padding:4px 0;cursor:default"><div class="cuerpo">
          <div class="meta" style="font-size:.95rem;flex-direction:column;gap:6px">
            <span>${icono('calendario')} ${esc(fmtFecha(e.fecha))}</span>
            <span>${icono('reloj')} ${esc(e.horaInicio)}${e.horaFin ? ' a ' + esc(e.horaFin) : ''} h</span>
            <span>${icono('lugar')} ${esc(e.lugar || 'Sin lugar indicado')}</span>
            <span>${icono('usuario')} Responsable: ${esc(e.responsableNombre || 'sin asignar')}</span>
          </div></div></div>
        ${e.descripcion ? `<div class="separador"></div><p class="pre">${esc(e.descripcion)}</p>` : ''}
      </div>
      ${!cancel && !pasada ? `<h3>¿Vas a asistir?</h3>
      <div class="pestanas" id="asist">
        <button data-a="si" class="${mia === 'si' ? 'activo' : ''}">Sí, asistiré</button>
        <button data-a="quizas" class="${mia === 'quizas' ? 'activo' : ''}">Tal vez</button>
        <button data-a="no" class="${mia === 'no' ? 'activo' : ''}">No podré</button>
      </div>` : ''}
      ${esLider() ? `<div class="tarjeta"><div class="tarjeta-titulo"><h3>Confirmaciones</h3><span class="insignia verde">${cuenta('si').length} asistirán</span></div>
        <p class="texto-2" style="margin:0 0 6px">Tal vez: ${cuenta('quizas').length} · No podrán: ${cuenta('no').length}</p>
        ${cuenta('si').length ? `<div class="personas">${cuenta('si').map(a => `<span class="persona"><span class="avatar chico">${esc((a.nombre || '?')[0])}</span>${esc(a.nombre)}</span>`).join('')}</div>` : ''}
      </div>` : ''}
      ${seccionesEvento.map((s, i) => `<div data-seccion="${i}">${s.html(e)}</div>`).join('')}
      <div class="acciones">
        ${!cancel && !pasada ? `<button class="btn sec chico" data-x="agendar">${icono('calendario')} Agendar en mi calendario</button>` : ''}
        <button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
        ${puedeEditarEvento(e) ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
          ${cancel ? `<button class="btn sec chico" data-x="reactivar">Reactivar</button>` : `<button class="btn sec chico" data-x="cancelar">Cancelar actividad</button>`}
          <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
      </div>`;
    $$('#asist button', m.el).forEach(b => b.onclick = () => confirmarAsistencia(e, b.dataset.a));
    seccionesEvento.forEach((s, i) => { const r = m.el.querySelector(`[data-seccion="${i}"]`); if (r && s.conectar) s.conectar(r, e, m); });
    const acc = (x, f) => { const b = $(`[data-x="${x}"]`, m.el); if (b) b.onclick = f; };
    acc('compartir', () => compartirTexto(`${e.titulo}\n${fmtFecha(e.fecha)} · ${e.horaInicio} h\n${e.lugar || ''}\n\nLa Séptima Trompeta — Unidos en la fe, firmes en Cristo`, 'Compartir actividad', { etiqueta: nombreTipo(e.tipo), titulo: e.titulo, cuerpo: `${fmtFecha(e.fecha).replace(/^./, c => c.toUpperCase())}\n${e.horaInicio}${e.horaFin ? ' a ' + e.horaFin : ''} h\n${e.lugar || ''}`, pie: '¡Te esperamos!' }));
    acc('agendar', () => agendarEnCalendario(e));
    acc('editar', () => formularioEvento(e));
    acc('cancelar', async () => {
      if (!await confirmar('¿Cancelar esta actividad? Los hermanos verán que fue cancelada.', { ok: 'Sí, cancelar', peligro: true })) return;
      try { await db.update('eventos', e.id, { estado: 'cancelado', actualizado: Date.now() }); toast('Actividad cancelada'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    acc('reactivar', async () => {
      try { await db.update('eventos', e.id, { estado: 'activo', actualizado: Date.now() }); toast('Actividad reactivada'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    acc('borrar', async () => {
      if (!await confirmar('¿Eliminar definitivamente esta actividad?', { ok: 'Eliminar', peligro: true })) return;
      try {
        await db.remove('eventos', e.id);
        const as2 = datos.asistencias.filter(a => a.eventoId === e.id);
        if (as2.length) await db.batch(as2.map(a => ({ op: 'delete', col: 'asistencias', id: a.id }))).catch(() => { });
        toast('Actividad eliminada'); m.cerrar();
      } catch (er) { toast(mensajeError(er), 'error'); }
    });
  };
  const off = alCambiar(['eventos', 'asistencias', 'usuarios', ...seccionesEvento.flatMap(s => s.claves || [])], dibujar);
  m = modal({ titulo: 'Detalle de la actividad', alCerrar: off });
  dibujar();
}

export async function confirmarAsistencia(e, estado) {
  try {
    await db.set('asistencias', `${e.id}_${uid()}`, { eventoId: e.id, uid: uid(), nombre: miNombre(), estado, fecha: e.fecha, actualizado: Date.now() });
    const txt = { si: '¡Gracias! Confirmaste tu asistencia.', quizas: 'Marcaste «tal vez».', no: 'Avisaste que no podrás asistir.' }[estado];
    toast(txt);
    if (estado === 'si') notificar('Asistencia confirmada', `${e.titulo} · ${fmtFecha(e.fecha)} a las ${e.horaInicio} h`, { ruta: '#/reuniones/' + e.id });
  } catch (er) { toast(mensajeError(er), 'error'); }
}
