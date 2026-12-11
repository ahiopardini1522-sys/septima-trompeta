// Organización de vigilias y turnos de oración
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, esAdmin, miNombre, nombreCompleto, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, fmtFecha, cajaFecha, hoyISO, sumarDias, fechaHora, localDT, parseDT, fmtDT, compartirTexto, vacio, agendarEnCalendario } from '../ui.js';
import { opcionesMiembros } from './comun.js';
import { notificar } from '../notificaciones.js';

const turnosDe = (vid) => datos.turnos.filter(t => t.vigiliaId === vid).sort((a, b) => a.inicio.localeCompare(b.inicio));
const inscritosDe = (tid) => datos.inscripciones.filter(i => i.turnoId === tid).sort((a, b) => (a.creado || 0) - (b.creado || 0));
const puedeEditarVigilia = (v) => esAdmin() || (puede('vigilias') && (v.creadoPor === uid() || v.responsableId === uid()));
const puedeGestionarTurnos = (v) => puede('vigilias');

function fechaFinDe(fecha, hi, hf) { return hf <= hi ? sumarDias(fecha, 1) : fecha; }

function generarTurnos(v, duracion, cupo) {
  const ini = fechaHora(v.fecha, v.horaInicio);
  const fin = fechaHora(v.fechaFin || v.fecha, v.horaFin);
  const out = [];
  let t = new Date(ini);
  let n = 0;
  while (t < fin && n < 96) {
    const t2 = new Date(Math.min(t.getTime() + duracion * 60000, fin.getTime()));
    out.push({ inicio: localDT(t), fin: localDT(t2), cupo });
    t = t2; n++;
  }
  return out;
}

async function crearTurnos(v, lista) {
  const ops = lista.map(t => ({
    op: 'set', col: 'turnos', data: {
      vigiliaId: v.id, fecha: v.fecha, inicio: t.inicio, fin: t.fin, cupo: t.cupo,
      responsableId: '', responsableNombre: '', estado: 'activo', creado: Date.now()
    }
  }));
  for (let i = 0; i < ops.length; i += 400) await db.batch(ops.slice(i, i + 400));
}

export function formularioVigilia(v = null, fechaInicial = null) {
  const nueva = !v;
  const val = v || { fecha: fechaInicial || hoyISO(), horaInicio: '22:00', horaFin: '06:00', duracionTurno: 60, cupoTurno: 3, generar: true };
  formulario({
    titulo: nueva ? 'Nueva vigilia' : 'Editar vigilia',
    campos: [
      { nombre: 'titulo', etiqueta: 'Nombre de la vigilia', requerido: true, ph: 'Ej.: Vigilia de clamor' },
      { nombre: 'fecha', etiqueta: 'Fecha de inicio', tipo: 'date', requerido: true },
      { nombre: 'horaInicio', etiqueta: 'Comienza', tipo: 'time', requerido: true, fila: true },
      { nombre: 'horaFin', etiqueta: 'Termina', tipo: 'time', requerido: true, fila: true },
      { nombre: 'lugar', etiqueta: 'Lugar', requerido: true, ph: 'Ej.: Templo central' },
      { nombre: 'responsableId', etiqueta: 'Responsable general', tipo: 'select', opciones: opcionesMiembros() },
      { nombre: 'descripcion', etiqueta: 'Motivos de oración / descripción', tipo: 'textarea' },
      ...(nueva ? [
        { nombre: 'generar', etiqueta: 'Crear los turnos de oración automáticamente', tipo: 'checkbox' },
        { nombre: 'duracionTurno', etiqueta: 'Duración de cada turno (min)', tipo: 'number', min: 15, max: 360, paso: 15, fila: true },
        { nombre: 'cupoTurno', etiqueta: 'Personas por turno', tipo: 'number', min: 1, max: 100, fila: true }
      ] : [])
    ],
    valores: val,
    boton: nueva ? 'Crear vigilia' : 'Guardar cambios',
    alEnviar: async (d) => {
      if (d.horaFin === d.horaInicio) throw new Error('La hora de fin no puede ser igual a la de inicio.');
      const r = usuarioPorId(d.responsableId);
      const base = {
        titulo: d.titulo, fecha: d.fecha, horaInicio: d.horaInicio, horaFin: d.horaFin,
        fechaFin: fechaFinDe(d.fecha, d.horaInicio, d.horaFin), lugar: d.lugar, descripcion: d.descripcion,
        responsableId: d.responsableId, responsableNombre: r ? nombreCompleto(r) : ''
      };
      try {
        if (nueva) {
          const dur = Number(d.duracionTurno) || 60, cupo = Number(d.cupoTurno) || 1;
          if (d.generar && (dur < 15)) throw new Error('Cada turno debe durar al menos 15 minutos.');
          const id = await db.add('vigilias', { ...base, duracionTurno: dur, cupoTurno: cupo, estado: 'activa', creadoPor: uid(), autorNombre: miNombre(), creado: Date.now(), actualizado: Date.now() });
          if (d.generar) await crearTurnos({ ...base, id }, generarTurnos(base, dur, cupo));
          toast('Vigilia creada');
          setTimeout(() => { location.hash = '#/vigilias/' + id; }, 250);
        } else {
          await db.update('vigilias', v.id, { ...base, actualizado: Date.now() });
          if (d.fecha !== v.fecha) {
            const ops = [
              ...turnosDe(v.id).map(t => ({ op: 'update', col: 'turnos', id: t.id, data: { fecha: d.fecha } })),
              ...datos.inscripciones.filter(i => i.vigiliaId === v.id).map(i => ({ op: 'update', col: 'inscripciones', id: i.id, data: { fecha: d.fecha } }))
            ];
            if (ops.length) await db.batch(ops);
            toast('Cambiaste la fecha: revisá los horarios de los turnos.');
          } else toast('Cambios guardados');
        }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

export default function vistaVigilias(ctx) {
  if (ctx.params[0]) return detalleVigilia(ctx, ctx.params[0]);
  if (puede('vigilias')) ctx.fab('mas', 'Nueva vigilia', () => formularioVigilia());
  let verPasadas = false;
  const dibujar = () => {
    const hoy = hoyISO();
    const futuras = datos.vigilias.filter(v => (v.fechaFin || v.fecha) >= hoy).sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio));
    const pasadas = datos.vigilias.filter(v => (v.fechaFin || v.fecha) < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const lista = verPasadas ? pasadas : futuras;
    ctx.el.innerHTML = `
      <div class="pestanas"><button data-p="0" class="${!verPasadas ? 'activo' : ''}">Próximas</button><button data-p="1" class="${verPasadas ? 'activo' : ''}">Anteriores</button></div>
      <a class="item" href="#/ayunos" style="text-decoration:none;color:inherit"><div class="acceso"><span class="ic" style="color:#8A5CC2">${icono('ayuno')}</span></div>
        <div class="cuerpo"><b>Ayunos</b><div class="meta"><span>${datos.ayunos.filter(a => a.fechaFin >= hoy && a.estado !== 'cancelado').length} convocados</span></div></div>${icono('derecha', 'width="18" height="18"')}</a>
      ${!listo('vigilias') ? '<div class="cargando"></div>' : lista.length ? lista.map(tarjetaVigilia).join('') :
        `<div class="tarjeta">${vacio(verPasadas ? 'No hay vigilias anteriores recientes.' : 'No hay vigilias programadas.' + (puede('vigilias') ? ' Tocá + para crear una.' : ''), 'vigilia')}</div>`}`;
    $$('[data-p]', ctx.el).forEach(b => b.onclick = () => { verPasadas = b.dataset.p === '1'; dibujar(); });
    $$('[data-vig]', ctx.el).forEach(el => el.onclick = () => { location.hash = '#/vigilias/' + el.dataset.vig; });
  };
  dibujar();
  return alCambiar(['vigilias', 'turnos', 'inscripciones'], dibujar);
}

function tarjetaVigilia(v) {
  const ts = turnosDe(v.id).filter(t => t.estado !== 'cancelado');
  const cupoTotal = ts.reduce((s, t) => s + (t.cupo || 1), 0);
  const ocupados = ts.reduce((s, t) => s + Math.min(inscritosDe(t.id).length, t.cupo || 1), 0);
  const mio = datos.inscripciones.some(i => i.vigiliaId === v.id && i.uid === uid());
  const pct = cupoTotal ? Math.round(ocupados * 100 / cupoTotal) : 0;
  return `<div class="tarjeta pulsable" data-vig="${esc(v.id)}">
    <div style="display:flex;gap:12px">${cajaFecha(v.fecha)}
      <div style="flex:1;min-width:0"><b style="font-size:1.05rem">${esc(v.titulo)}</b>
        <div class="texto-2" style="font-size:.88rem">${esc(v.horaInicio)} a ${esc(v.horaFin)} h${v.fechaFin && v.fechaFin !== v.fecha ? ' (termina el ' + esc(fmtFecha(v.fechaFin, { corto: true })) + ')' : ''}</div>
        <div class="texto-2" style="font-size:.88rem">${esc(v.lugar || '')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          ${v.estado === 'cancelada' ? '<span class="insignia rojo">Cancelada</span>' : ''}
          ${mio ? '<span class="insignia verde">Estoy anotado</span>' : ''}
          <span class="insignia">${ts.length} turno${ts.length === 1 ? '' : 's'}</span>
        </div></div></div>
    ${ts.length ? `<div class="turno" style="border:0;padding:0;margin:8px 0 0;background:none"><div class="barra-cupo"><i style="width:${pct}%"></i></div>
      <small class="texto-2">${ocupados} de ${cupoTotal} lugares cubiertos</small></div>` : ''}
  </div>`;
}

function detalleVigilia(ctx, id) {
  const dibujar = () => {
    const v = datos.vigilias.find(x => x.id === id);
    if (!v) {
      ctx.el.innerHTML = listo('vigilias') ? `<div class="tarjeta">${vacio('Esta vigilia no existe o fue eliminada.', 'vigilia')}</div><a class="btn sec bloque" href="#/vigilias">Volver a vigilias</a>` : '<div class="cargando"></div>';
      return;
    }
    ctx.titulo('Vigilia');
    const ts = turnosDe(id);
    const gestiona = puedeGestionarTurnos(v);
    const cancelada = v.estado === 'cancelada';
    const terminada = (v.fechaFin || v.fecha) < hoyISO();
    const misIns = datos.inscripciones.filter(i => i.vigiliaId === id && i.uid === uid());
    ctx.el.innerHTML = `
      <div class="tarjeta" style="border-color:rgba(212,175,55,.5)">
        <div style="display:flex;gap:12px;align-items:center">${cajaFecha(v.fecha)}
          <div><h2 style="margin:0">${esc(v.titulo)}</h2>
          ${cancelada ? '<span class="insignia rojo">Cancelada</span>' : terminada ? '<span class="insignia">Finalizada</span>' : '<span class="insignia oro">Programada</span>'}</div></div>
        <div class="meta texto-2" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">
          <span>${icono('calendario', 'width="16" height="16"')} ${esc(fmtFecha(v.fecha))}${v.fechaFin && v.fechaFin !== v.fecha ? ' al ' + esc(fmtFecha(v.fechaFin)) : ''}</span>
          <span>${icono('reloj', 'width="16" height="16"')} De ${esc(v.horaInicio)} a ${esc(v.horaFin)} h</span>
          <span>${icono('lugar', 'width="16" height="16"')} ${esc(v.lugar || '')}</span>
          <span>${icono('usuario', 'width="16" height="16"')} Responsable: ${esc(v.responsableNombre || 'sin asignar')}</span>
        </div>
        ${v.descripcion ? `<div class="separador"></div><p class="pre" style="margin:0">${esc(v.descripcion)}</p>` : ''}
        ${misIns.length ? `<div class="separador"></div><b>Tus turnos:</b> ${misIns.map(i => { const t = datos.turnos.find(t => t.id === i.turnoId); return t ? `<span class="insignia verde">${fmtDT(t.inicio)}–${fmtDT(t.fin)}${i.confirmado ? ' ✓' : ''}</span>` : ''; }).join(' ')}` : ''}
        <div class="acciones">
          ${!cancelada && !terminada ? `<button class="btn sec chico" data-x="agendar">${icono('calendario')} Agendar</button>` : ''}
          <button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir cronograma</button>
          ${puedeEditarVigilia(v) ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
            <button class="btn sec chico" data-x="${cancelada ? 'reactivar' : 'cancelar'}">${cancelada ? 'Reactivar' : 'Cancelar vigilia'}</button>
            <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
        </div>
      </div>

      <div class="seccion-titulo"><h2>Cronograma de turnos</h2>
        ${gestiona && !cancelada ? `<button class="link" data-x="agregar">+ Agregar turno</button>` : ''}</div>
      ${!ts.length ? `<div class="tarjeta">${vacio('Todavía no hay turnos en esta vigilia.', 'reloj')}
          ${gestiona ? '<button class="btn oro bloque" data-x="generar">Generar turnos automáticamente</button>' : ''}</div>` :
        ts.map(t => tarjetaTurno(v, t, gestiona, cancelada || terminada)).join('')}
    `;
    const acc = (x, f) => $$(`[data-x="${x}"]`, ctx.el).forEach(b => b.onclick = f);
    acc('compartir', () => compartirTexto(textoCronograma(v), 'Compartir vigilia', { etiqueta: 'Vigilia', titulo: v.titulo, cuerpo: `${fmtFecha(v.fecha).replace(/^./, c => c.toUpperCase())}\nDe ${v.horaInicio} a ${v.horaFin} h\n${v.lugar || ''}`, pie: 'Velad y orad (Mateo 26:41)' }));
    acc('agendar', () => {
      const mio = misIns[0] && datos.turnos.find(t => t.id === misIns[0].turnoId);
      if (mio) agendarEnCalendario({ titulo: 'Mi turno de oración: ' + v.titulo, fecha: mio.inicio.slice(0, 10), horaInicio: fmtDT(mio.inicio), fechaFin: mio.fin.slice(0, 10), horaFin: fmtDT(mio.fin), lugar: v.lugar, descripcion: v.descripcion });
      else agendarEnCalendario({ ...v });
    });
    acc('editar', () => formularioVigilia(v));
    acc('cancelar', async () => {
      if (!await confirmar('¿Cancelar la vigilia? Los hermanos verán que fue cancelada.', { ok: 'Sí, cancelar', peligro: true })) return;
      await guardar(() => db.update('vigilias', id, { estado: 'cancelada', actualizado: Date.now() }), 'Vigilia cancelada');
    });
    acc('reactivar', () => guardar(() => db.update('vigilias', id, { estado: 'activa', actualizado: Date.now() }), 'Vigilia reactivada'));
    acc('borrar', async () => {
      if (!await confirmar('¿Eliminar la vigilia con todos sus turnos e inscripciones? No se puede deshacer.', { ok: 'Eliminar', peligro: true })) return;
      const ops = [
        ...datos.inscripciones.filter(i => i.vigiliaId === id).map(i => ({ op: 'delete', col: 'inscripciones', id: i.id })),
        ...turnosDe(id).map(t => ({ op: 'delete', col: 'turnos', id: t.id })),
        { op: 'delete', col: 'vigilias', id }
      ];
      try { for (let i = 0; i < ops.length; i += 400) await db.batch(ops.slice(i, i + 400)); toast('Vigilia eliminada'); location.hash = '#/vigilias'; }
      catch (er) { toast(mensajeError(er), 'error'); }
    });
    acc('agregar', () => formularioTurno(v));
    acc('generar', () => formularioGenerar(v));
    $$('[data-t]', ctx.el).forEach(b => b.onclick = () => accionTurno(v, b.dataset.t, b.dataset.accion, b.dataset.uid));
  };
  dibujar();
  return alCambiar(['vigilias', 'turnos', 'inscripciones', 'usuarios'], dibujar);
}

function tarjetaTurno(v, t, gestiona, cerrada) {
  const ins = inscritosDe(t.id);
  const cupo = t.cupo || 1;
  const mia = ins.find(i => i.uid === uid());
  const lleno = ins.length >= cupo;
  const cancel = t.estado === 'cancelado';
  const pct = Math.min(100, Math.round(ins.length * 100 / cupo));
  return `<div class="turno ${lleno ? 'lleno' : ''} ${cancel ? 'cancelado' : ''} ${mia ? 'mio' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <span class="hora">${fmtDT(t.inicio)} – ${fmtDT(t.fin)}</span>
      ${cancel ? '<span class="insignia rojo">Turno cancelado</span>' : lleno ? '<span class="insignia verde">Completo</span>' : `<span class="insignia oro">${cupo - ins.length} lugar${cupo - ins.length === 1 ? '' : 'es'} libre${cupo - ins.length === 1 ? '' : 's'}</span>`}
    </div>
    <div class="texto-2" style="font-size:.85rem">Responsable del turno: ${esc(t.responsableNombre || 'sin asignar')}</div>
    <div class="barra-cupo"><i style="width:${pct}%"></i></div>
    <div class="personas">${ins.length ? ins.map(i => `<span class="persona"><span class="avatar chico">${esc((i.nombre || '?')[0])}</span>${esc(i.nombre)}${i.confirmado ? ' <span class="ok" title="Asistencia confirmada">✓</span>' : ''}${gestiona && !cerrada ? ` <button class="btn-icono" style="width:22px;height:22px" data-t="${t.id}" data-accion="quitar" data-uid="${esc(i.uid)}" aria-label="Quitar a ${esc(i.nombre)}">${icono('x', 'width="14" height="14"')}</button>` : ''}</span>`).join('') : '<span class="texto-2" style="font-size:.85rem">Nadie anotado todavía</span>'}</div>
    ${!cancel && !cerrada ? `<div class="acciones">
      ${mia ? `${!mia.confirmado ? `<button class="btn chico oro" data-t="${t.id}" data-accion="confirmar">${icono('check')} Confirmar asistencia</button>` : '<span class="insignia verde" style="align-self:center">Asistencia confirmada</span>'}
               <button class="btn chico sec" data-t="${t.id}" data-accion="salir">Salir del turno</button>`
        : (!lleno ? `<button class="btn chico" data-t="${t.id}" data-accion="anotarme">${icono('mas')} Anotarme</button>` : '')}
      ${gestiona ? `<button class="btn chico sec" data-t="${t.id}" data-accion="registrar">Registrar hermano</button>
        <button class="btn chico sec" data-t="${t.id}" data-accion="editar">${icono('editar')}</button>` : ''}
    </div>` : ''}
    ${gestiona && !cerrada && cancel ? `<div class="acciones"><button class="btn chico sec" data-t="${t.id}" data-accion="editar">${icono('editar')} Editar / reactivar</button></div>` : ''}
  </div>`;
}

async function guardar(fn, ok) {
  try { await fn(); if (ok) toast(ok); return true; } catch (er) { toast(mensajeError(er), 'error'); return false; }
}

async function inscribir(v, t, persona, registradoPor = null) {
  const ins = inscritosDe(t.id);
  if (ins.some(i => i.uid === persona.uid)) { toast('Ya está anotado en este turno'); return false; }
  if (ins.length >= (t.cupo || 1)) { toast('El turno ya está completo', 'error'); return false; }
  return guardar(() => db.set('inscripciones', `${t.id}_${persona.uid}`, {
    turnoId: t.id, vigiliaId: v.id, fecha: v.fecha, uid: persona.uid, nombre: persona.nombre,
    confirmado: false, creado: Date.now(), registradoPor: registradoPor || persona.uid
  }), registradoPor ? 'Participante registrado' : '¡Te anotaste! Dios te bendiga.');
}

async function accionTurno(v, tid, accion, uidPersona) {
  const t = datos.turnos.find(x => x.id === tid); if (!t) return;
  const yo = uid();
  if (accion === 'anotarme') {
    const ok = await inscribir(v, t, { uid: yo, nombre: miNombre() });
    if (ok) notificar('Te anotaste en la vigilia', `${v.titulo}: turno de ${fmtDT(t.inicio)} a ${fmtDT(t.fin)} h (${fmtFecha(v.fecha, { corto: true })})`, { ruta: '#/vigilias/' + v.id });
  } else if (accion === 'salir') {
    if (!await confirmar('¿Salir de este turno de oración?', { ok: 'Salir del turno' })) return;
    guardar(() => db.remove('inscripciones', `${tid}_${yo}`), 'Saliste del turno');
  } else if (accion === 'confirmar') {
    const ok = await guardar(() => db.update('inscripciones', `${tid}_${yo}`, { confirmado: true }), 'Asistencia confirmada');
    if (ok) notificar('Asistencia confirmada', `${v.titulo}: ${fmtDT(t.inicio)}–${fmtDT(t.fin)} h`, { ruta: '#/vigilias/' + v.id });
  } else if (accion === 'quitar') {
    const i = inscritosDe(tid).find(x => x.uid === uidPersona);
    if (!await confirmar(`¿Quitar a ${i?.nombre || 'este hermano'} del turno?`, { ok: 'Quitar', peligro: true })) return;
    guardar(() => db.remove('inscripciones', `${tid}_${uidPersona}`), 'Participante quitado');
  } else if (accion === 'registrar') {
    const ya = new Set(inscritosDe(tid).map(i => i.uid));
    const ops = opcionesMiembros('Elegí un hermano').filter(([id]) => !ya.has(id));
    formulario({
      titulo: 'Registrar participante',
      campos: [{ nombre: 'persona', etiqueta: `Turno ${fmtDT(t.inicio)}–${fmtDT(t.fin)}`, tipo: 'select', opciones: ops, requerido: true }],
      boton: 'Registrar',
      alEnviar: async (d) => {
        const u = usuarioPorId(d.persona); if (!u) throw new Error('Elegí un hermano.');
        const ok = await inscribir(v, t, { uid: u.id, nombre: nombreCompleto(u) }, yo);
        if (!ok) throw new Error('No se pudo registrar.');
      }
    });
  } else if (accion === 'editar') {
    formularioTurno(v, t);
  }
}

function formularioTurno(v, t = null) {
  const nuevo = !t;
  const ultimo = turnosDe(v.id).slice(-1)[0];
  const ini = t ? parseDT(t.inicio) : (ultimo ? parseDT(ultimo.fin) : fechaHora(v.fecha, v.horaInicio));
  const fin = t ? parseDT(t.fin) : new Date(ini.getTime() + (v.duracionTurno || 60) * 60000);
  const hh = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const iso = (d) => localDT(d).slice(0, 10);
  formulario({
    titulo: nuevo ? 'Agregar turno' : 'Editar turno',
    campos: [
      { nombre: 'fechaIni', etiqueta: 'Día', tipo: 'date', requerido: true },
      { nombre: 'horaIni', etiqueta: 'Desde', tipo: 'time', requerido: true, fila: true },
      { nombre: 'horaFin', etiqueta: 'Hasta', tipo: 'time', requerido: true, fila: true },
      { nombre: 'cupo', etiqueta: 'Personas en este turno', tipo: 'number', min: 1, max: 100, requerido: true },
      { nombre: 'responsableId', etiqueta: 'Responsable del turno', tipo: 'select', opciones: opcionesMiembros() },
      ...(!nuevo ? [{ nombre: 'cancelado', etiqueta: 'Turno cancelado', tipo: 'checkbox' }] : [])
    ],
    valores: { fechaIni: iso(ini), horaIni: hh(ini), horaFin: hh(fin), cupo: t?.cupo || v.cupoTurno || 1, responsableId: t?.responsableId || '', cancelado: t?.estado === 'cancelado' },
    boton: nuevo ? 'Agregar turno' : 'Guardar turno',
    extraHtml: !nuevo ? `<button type="button" class="btn peligro bloque" id="borrar-turno" style="margin-bottom:10px">${icono('borrar')} Eliminar turno</button>` : '',
    alMontar: (form, m) => {
      const b = $('#borrar-turno', form);
      if (b) b.onclick = async () => {
        if (!await confirmar('¿Eliminar este turno y sus inscripciones?', { ok: 'Eliminar', peligro: true })) return;
        const ok = await guardar(() => db.batch([
          ...inscritosDe(t.id).map(i => ({ op: 'delete', col: 'inscripciones', id: i.id })),
          { op: 'delete', col: 'turnos', id: t.id }
        ]), 'Turno eliminado');
        if (ok) m.cerrar();
      };
    },
    alEnviar: async (d) => {
      const i = fechaHora(d.fechaIni, d.horaIni);
      let f = fechaHora(d.fechaIni, d.horaFin);
      if (f <= i) f = new Date(f.getTime() + 86400000);
      const r = usuarioPorId(d.responsableId);
      const cupo = Math.max(1, Number(d.cupo) || 1);
      const datosT = { inicio: localDT(i), fin: localDT(f), cupo, responsableId: d.responsableId, responsableNombre: r ? nombreCompleto(r) : '' };
      try {
        if (nuevo) await db.add('turnos', { ...datosT, vigiliaId: v.id, fecha: v.fecha, estado: 'activo', creado: Date.now() });
        else {
          if (cupo < inscritosDe(t.id).length) throw new Error(`Ya hay ${inscritosDe(t.id).length} anotados: el cupo no puede ser menor.`);
          await db.update('turnos', t.id, { ...datosT, estado: d.cancelado ? 'cancelado' : 'activo' });
        }
        toast(nuevo ? 'Turno agregado' : 'Turno guardado');
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

function formularioGenerar(v) {
  formulario({
    titulo: 'Generar turnos',
    campos: [
      { nombre: 'duracion', etiqueta: 'Duración de cada turno (minutos)', tipo: 'number', min: 15, max: 360, paso: 15, requerido: true },
      { nombre: 'cupo', etiqueta: 'Personas por turno', tipo: 'number', min: 1, max: 100, requerido: true }
    ],
    valores: { duracion: v.duracionTurno || 60, cupo: v.cupoTurno || 3 },
    boton: 'Generar',
    alEnviar: async (d) => {
      if (Number(d.duracion) < 15) throw new Error('Cada turno debe durar al menos 15 minutos.');
      const lista = generarTurnos(v, Number(d.duracion), Math.max(1, Number(d.cupo)));
      try { await crearTurnos(v, lista); await db.update('vigilias', v.id, { duracionTurno: Number(d.duracion), cupoTurno: Number(d.cupo) }); toast(`${lista.length} turnos creados`); }
      catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

function textoCronograma(v) {
  const ts = turnosDe(v.id).filter(t => t.estado !== 'cancelado');
  return `🔥 ${v.titulo}\n${fmtFecha(v.fecha)} · ${v.horaInicio} a ${v.horaFin} h\n📍 ${v.lugar || ''}\n\nTURNOS DE ORACIÓN:\n` +
    ts.map(t => `• ${fmtDT(t.inicio)}–${fmtDT(t.fin)}: ${inscritosDe(t.id).map(i => i.nombre).join(', ') || '(libre)'}`).join('\n') +
    `\n\n«Velad y orad» — Mateo 26:41\nLa Séptima Trompeta`;
}
