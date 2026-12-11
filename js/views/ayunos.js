// Ayunos congregacionales: convocar, unirse y acompañar día a día
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, esAdmin, miNombre, nombreCompleto, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, fmtFecha, cajaFecha, hoyISO, sumarDias, parseISO, fechaHora, compartirTexto, agendarEnCalendario, vacio } from '../ui.js';
import { opcionesMiembros, itemAyuno } from './comun.js';
import { notificar } from '../notificaciones.js';

export const TIPOS_AYUNO = [
  ['total', 'Ayuno total'],
  ['parcial', 'Ayuno parcial (hasta una hora del día)'],
  ['daniel', 'Ayuno de Daniel (frutas, verduras y agua)'],
  ['liquidos', 'Sólo líquidos'],
  ['libre', 'Libre: cada hermano elige su modalidad']
];
const MODALIDADES = TIPOS_AYUNO.filter(t => t[0] !== 'libre');
export const nombreTipoAyuno = (t) => (TIPOS_AYUNO.find(x => x[0] === t) || [, 'Ayuno'])[1];
const nombreModalidad = (t) => nombreTipoAyuno(t).replace(/ \(.*\)$/, '');
const AVISO_SALUD = 'Si tenés alguna condición de salud, estás embarazada o tomás medicación, consultá a tu médico antes de ayunar. Podés unirte con un ayuno parcial: lo importante es el corazón.';

const ayunantesDe = (id) => datos.ayunantes.filter(a => a.ayunoId === id);
const miParticipacion = (id) => datos.ayunantes.find(a => a.ayunoId === id && a.uid === uid());
const puedeEditar = (a) => esAdmin() || (puede('ayunos') && (a.creadoPor === uid() || a.responsableId === uid()));

function diasDe(a) {
  const out = []; let d = a.fechaInicio;
  while (d <= a.fechaFin && out.length < 60) { out.push(d); d = sumarDias(d, 1); }
  return out;
}

export function estadoAyuno(a) {
  const ahora = new Date();
  const ini = fechaHora(a.fechaInicio, a.horaInicio);
  const fin = fechaHora(a.fechaFin, a.horaFin);
  if (a.estado === 'cancelado') return { clave: 'cancelado', texto: 'Cancelado' };
  if (ahora < ini) {
    const ms = ini - ahora;
    if (ms < 86400000) { const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000); return { clave: 'pronto', texto: 'Empieza en ' + (h ? `${h} h${m ? ` ${m} min` : ''}` : `${Math.max(1, m)} min`) }; }
    if (a.fechaInicio === sumarDias(hoyISO(), 1)) return { clave: 'pronto', texto: `Empieza mañana a las ${a.horaInicio} h` };
    return { clave: 'proximo', texto: `Empieza el ${fmtFecha(a.fechaInicio)}` };
  }
  if (ahora <= fin) {
    const dias = diasDe(a); const i = dias.indexOf(hoyISO()) + 1;
    return { clave: 'curso', texto: dias.length > 1 && i > 0 ? `En curso: día ${i} de ${dias.length}` : `En curso hasta las ${a.horaFin} h` };
  }
  return { clave: 'fin', texto: 'Finalizado' };
}

export function formularioAyuno(a = null, fechaInicial = null) {
  const nuevo = !a;
  const f0 = fechaInicial || hoyISO();
  formulario({
    titulo: nuevo ? 'Convocar un ayuno' : 'Editar ayuno',
    campos: [
      { nombre: 'titulo', etiqueta: 'Nombre del ayuno', requerido: true, ph: 'Ej.: Ayuno por las familias' },
      { nombre: 'tipo', etiqueta: 'Tipo de ayuno', tipo: 'select', opciones: TIPOS_AYUNO },
      { nombre: 'fechaInicio', etiqueta: 'Desde el día', tipo: 'date', requerido: true, fila: true },
      { nombre: 'fechaFin', etiqueta: 'Hasta el día', tipo: 'date', requerido: true, fila: true },
      { nombre: 'horaInicio', etiqueta: 'Comienza a las', tipo: 'time', requerido: true, fila: true },
      { nombre: 'horaFin', etiqueta: 'Termina a las', tipo: 'time', requerido: true, fila: true },
      { nombre: 'motivos', etiqueta: 'Motivos de oración', tipo: 'textarea', ph: 'Un motivo por renglón' },
      { nombre: 'versiculo', etiqueta: 'Versículo o palabra para el ayuno', tipo: 'textarea', filas: 3 },
      { nombre: 'cierre', etiqueta: 'Cierre del ayuno (opcional)', ph: 'Ej.: Culto de cierre el domingo 18 h en el templo' },
      { nombre: 'responsableId', etiqueta: 'Responsable', tipo: 'select', opciones: opcionesMiembros() }
    ],
    valores: a || { tipo: 'parcial', fechaInicio: f0, fechaFin: f0, horaInicio: '06:00', horaFin: '18:00' },
    boton: nuevo ? 'Convocar ayuno' : 'Guardar cambios',
    alEnviar: async (d) => {
      if (d.fechaFin < d.fechaInicio) throw new Error('El día de fin no puede ser anterior al de inicio.');
      if (d.fechaFin === d.fechaInicio && d.horaFin <= d.horaInicio) throw new Error('La hora de fin debe ser posterior a la de inicio.');
      if (diasDe({ fechaInicio: d.fechaInicio, fechaFin: d.fechaFin }).length > 40) throw new Error('El ayuno puede durar como máximo 40 días.');
      const r = usuarioPorId(d.responsableId);
      const base = { ...d, responsableNombre: r ? nombreCompleto(r) : '' };
      try {
        if (nuevo) {
          const id = await db.add('ayunos', { ...base, estado: 'activo', creadoPor: uid(), autorNombre: miNombre(), creado: Date.now(), actualizado: Date.now() });
          toast('Ayuno convocado');
          setTimeout(() => { location.hash = '#/ayunos/' + id; }, 250);
        } else {
          await db.update('ayunos', a.id, { ...base, actualizado: Date.now() });
          if (d.fechaFin !== a.fechaFin) {
            const ops = ayunantesDe(a.id).map(x => ({ op: 'update', col: 'ayunantes', id: x.id, data: { fecha: d.fechaFin } }));
            if (ops.length) await db.batch(ops).catch(() => { });
          }
          toast('Cambios guardados');
        }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

export default function vistaAyunos(ctx) {
  if (ctx.params[0]) return detalleAyuno(ctx, ctx.params[0]);
  if (puede('ayunos')) ctx.fab('mas', 'Convocar un ayuno', () => formularioAyuno());
  let anteriores = false;
  const dibujar = () => {
    const hoy = hoyISO();
    const l = datos.ayunos.filter(a => anteriores ? a.fechaFin < hoy : a.fechaFin >= hoy)
      .sort((a, b) => anteriores ? b.fechaInicio.localeCompare(a.fechaInicio) : a.fechaInicio.localeCompare(b.fechaInicio));
    ctx.el.innerHTML = `
      <div class="pestanas"><button data-p="0" class="${!anteriores ? 'activo' : ''}">Próximos y en curso</button><button data-p="1" class="${anteriores ? 'activo' : ''}">Anteriores</button></div>
      <div class="grupo" id="lista">${!listo('ayunos') ? '<div class="cargando"></div>' : l.length ? l.map(itemAyuno).join('') :
        vacio(anteriores ? 'No hay ayunos anteriores recientes.' : 'No hay ayunos convocados.' + (puede('ayunos') ? ' Tocá + para convocar uno.' : ''), 'ayuno')}</div>
      <p class="firma-pie" style="font-size:.95rem">«Mas tú, cuando ayunes, unge tu cabeza y lava tu rostro, para no mostrar a los hombres que ayunas, sino a tu Padre que está en secreto.» Mateo 6:17-18</p>`;
    $$('[data-p]', ctx.el).forEach(b => b.onclick = () => { anteriores = b.dataset.p === '1'; dibujar(); });
    $$('[data-abrir]', ctx.el).forEach(el => el.onclick = () => { location.hash = '#/ayunos/' + el.dataset.id; });
  };
  dibujar();
  return alCambiar(['ayunos', 'ayunantes'], dibujar);
}

function detalleAyuno(ctx, id) {
  const dibujar = () => {
    const a = datos.ayunos.find(x => x.id === id);
    if (!a) { ctx.el.innerHTML = listo('ayunos') ? `<div class="tarjeta">${vacio('Este ayuno no existe o fue eliminado.', 'ayuno')}</div><a class="btn sec bloque" href="#/ayunos">Volver a ayunos</a>` : '<div class="cargando"></div>'; return; }
    ctx.titulo('Ayuno');
    const est = estadoAyuno(a);
    const yo = miParticipacion(id);
    const todos = ayunantesDe(id);
    const visibles = todos.filter(x => !x.oculto);
    const privados = todos.length - visibles.length;
    const dias = diasDe(a);
    const abierto = est.clave !== 'fin' && est.clave !== 'cancelado';
    const motivos = (a.motivos || '').split('\n').map(m => m.trim()).filter(Boolean);
    ctx.el.innerHTML = `
      <div class="tarjeta">
        <div style="display:flex;gap:12px;align-items:center">${cajaFecha(a.fechaInicio)}
          <div style="min-width:0"><h2 style="margin:0">${esc(a.titulo)}</h2>
            <span class="insignia ${est.clave === 'curso' ? 'verde' : est.clave === 'cancelado' ? 'rojo' : est.clave === 'fin' ? '' : 'oro'}">${esc(est.texto)}</span></div></div>
        <div class="texto-2" style="display:flex;flex-direction:column;gap:6px;margin-top:14px;font-size:.95rem">
          <span>${icono('ayuno', 'width="16" height="16"')} ${esc(nombreTipoAyuno(a.tipo))}</span>
          <span>${icono('calendario', 'width="16" height="16"')} ${dias.length > 1 ? `Del ${esc(fmtFecha(a.fechaInicio))} al ${esc(fmtFecha(a.fechaFin))}` : esc(fmtFecha(a.fechaInicio))}</span>
          <span>${icono('reloj', 'width="16" height="16"')} De ${esc(a.horaInicio)} a ${esc(a.horaFin)} h${dias.length > 1 ? ' (cada día)' : ''}</span>
          ${a.responsableNombre ? `<span>${icono('usuario', 'width="16" height="16"')} Responsable: ${esc(a.responsableNombre)}</span>` : ''}
          ${a.cierre ? `<span>${icono('iglesia', 'width="16" height="16"')} ${esc(a.cierre)}</span>` : ''}
        </div>
        ${a.versiculo ? `<div class="versiculo" style="margin:14px 0 0"><p class="pre" style="margin:0;font-family:var(--serif);font-size:1.08rem;font-style:italic">${esc(a.versiculo)}</p></div>` : ''}
        <div class="acciones">
          ${abierto ? `<button class="btn sec chico" data-x="agendar">${icono('calendario')} Agendar</button>` : ''}
          <button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
          ${puedeEditar(a) ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
            <button class="btn sec chico" data-x="${a.estado === 'cancelado' ? 'reactivar' : 'cancelar'}">${a.estado === 'cancelado' ? 'Reactivar' : 'Cancelar ayuno'}</button>
            <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
        </div>
      </div>

      ${motivos.length ? `<div class="seccion-titulo"><h2>Motivos de oración</h2></div>
        <div class="grupo">${motivos.map(m => `<div class="item" style="cursor:default"><div class="acceso"><span class="ic">${icono('oracion')}</span></div><div class="cuerpo">${esc(m)}</div></div>`).join('')}</div>` : ''}

      <div class="seccion-titulo"><h2>Mi ayuno</h2></div>
      ${yo ? `<div class="tarjeta" style="border-color:var(--oro)">
          <p style="margin:0 0 4px"><b>Te uniste a este ayuno</b></p>
          <p class="texto-2" style="margin:0">Modalidad: ${esc(nombreModalidad(yo.modalidad))}${yo.oculto ? '. Tu nombre no se muestra a los demás.' : ''}</p>
          ${dias.length ? `<p class="texto-2" style="margin:12px 0 6px;font-size:.88rem">Marcá cada día que pudiste cumplir:</p>
          <div class="franja-semana" style="grid-template-columns:repeat(${Math.min(dias.length, 7)},1fr)">${dias.map(d => {
            const ok = (yo.dias || []).includes(d); const futuro = d > hoyISO();
            return `<button data-dia="${d}" ${futuro ? 'disabled style="opacity:.45"' : ''} class="${ok ? 'hoy' : ''}" aria-pressed="${ok}" aria-label="${esc(fmtFecha(d))}${ok ? ', cumplido' : ''}"><small>${esc(fmtFecha(d, { corto: true }).split(' ')[0])}</small><b>${parseISO(d).getDate()}</b><span style="font-size:.75rem;height:14px">${ok ? '✓' : ''}</span></button>`;
          }).join('')}</div>` : ''}
          <div class="acciones">
            <button class="btn sec chico" data-x="modalidad">Cambiar modalidad</button>
            ${abierto ? '<button class="btn sec chico" data-x="dejar">Dejar el ayuno</button>' : ''}
          </div></div>`
        : abierto ? `<div class="tarjeta"><p style="margin:0 0 12px">¿Te unís a este ayuno? Tu compromiso anima a la iglesia, y vas a recibir recordatorios.</p>
          <button class="btn oro bloque" data-x="unirme">${icono('ayuno')} Me uno al ayuno</button>
          <p class="texto-2" style="font-size:.8rem;margin:12px 0 0">${esc(AVISO_SALUD)}</p></div>`
        : `<div class="tarjeta">${vacio('No participaste de este ayuno.', 'ayuno')}</div>`}

      <div class="seccion-titulo"><h2>Hermanos unidos</h2><span class="insignia oro">${todos.length}</span></div>
      ${todos.length ? `<div class="tarjeta"><div class="personas">${visibles.map(x => `<span class="persona"><span class="avatar chico">${esc((x.nombre || '?')[0])}</span>${esc(x.nombre)}</span>`).join('')}
        ${privados ? `<span class="persona" style="padding-left:10px">${icono('candado', 'width="13" height="13"')} ${privados} en privado</span>` : ''}</div></div>`
        : `<div class="tarjeta">${vacio('Todavía nadie se unió. ¡Podés ser el primero!', 'personas')}</div>`}
    `;
    const acc = (x, f) => $$(`[data-x="${x}"]`, ctx.el).forEach(b => b.onclick = f);
    acc('unirme', () => unirse(a));
    acc('modalidad', () => unirse(a, yo));
    acc('dejar', async () => {
      if (!await confirmar('¿Dejar este ayuno? Podés volver a unirte cuando quieras.', { ok: 'Dejar el ayuno' })) return;
      try { await db.remove('ayunantes', `${id}_${uid()}`); toast('Dejaste el ayuno'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    $$('[data-dia]', ctx.el).forEach(b => b.onclick = async () => {
      const d = b.dataset.dia; const ya = (yo.dias || []).includes(d);
      try { await db.update('ayunantes', `${id}_${uid()}`, { dias: ya ? db.quitar(d) : db.union(d) }); if (!ya) toast('¡Día cumplido! Dios ve en lo secreto.'); }
      catch (er) { toast(mensajeError(er), 'error'); }
    });
    acc('agendar', () => agendarEnCalendario({ titulo: 'Ayuno: ' + a.titulo, fecha: a.fechaInicio, horaInicio: a.horaInicio, fechaFin: a.fechaFin, horaFin: a.horaFin, lugar: a.cierre || '', descripcion: [nombreTipoAyuno(a.tipo), a.motivos].filter(Boolean).join('\n\n') }));
    acc('compartir', () => compartirTexto(`🙏 ${a.titulo}\n${nombreTipoAyuno(a.tipo)}\n${dias.length > 1 ? `Del ${fmtFecha(a.fechaInicio)} al ${fmtFecha(a.fechaFin)}` : fmtFecha(a.fechaInicio)}, de ${a.horaInicio} a ${a.horaFin} h${motivos.length ? '\n\nMotivos:\n' + motivos.map(m => '• ' + m).join('\n') : ''}${a.versiculo ? '\n\n' + a.versiculo : ''}${a.cierre ? '\n\n' + a.cierre : ''}\n\nLa Séptima Trompeta`, 'Compartir ayuno', { etiqueta: 'Ayuno congregacional', titulo: a.titulo, cuerpo: `${dias.length > 1 ? `Del ${fmtFecha(a.fechaInicio, { corto: true })} al ${fmtFecha(a.fechaFin, { corto: true })}` : fmtFecha(a.fechaInicio)}\nDe ${a.horaInicio} a ${a.horaFin} h\n${nombreTipoAyuno(a.tipo).replace(/ \(.*\)$/, '')}`, pie: 'Unite en oración' }));
    acc('editar', () => formularioAyuno(a));
    acc('cancelar', async () => {
      if (!await confirmar('¿Cancelar este ayuno? Los hermanos verán que fue cancelado.', { ok: 'Sí, cancelar', peligro: true })) return;
      try { await db.update('ayunos', id, { estado: 'cancelado', actualizado: Date.now() }); toast('Ayuno cancelado'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    acc('reactivar', async () => { try { await db.update('ayunos', id, { estado: 'activo', actualizado: Date.now() }); toast('Ayuno reactivado'); } catch (er) { toast(mensajeError(er), 'error'); } });
    acc('borrar', async () => {
      if (!await confirmar('¿Eliminar este ayuno y la lista de hermanos unidos? No se puede deshacer.', { ok: 'Eliminar', peligro: true })) return;
      try {
        await db.batch([...ayunantesDe(id).map(x => ({ op: 'delete', col: 'ayunantes', id: x.id })), { op: 'delete', col: 'ayunos', id }]);
        toast('Ayuno eliminado'); location.hash = '#/ayunos';
      } catch (er) { toast(mensajeError(er), 'error'); }
    });
  };
  dibujar();
  const reloj = setInterval(dibujar, 60000);
  const off = alCambiar(['ayunos', 'ayunantes'], dibujar);
  return () => { off(); clearInterval(reloj); };
}

function unirse(a, actual = null) {
  formulario({
    titulo: actual ? 'Mi modalidad' : 'Me uno al ayuno',
    campos: [
      { nombre: 'modalidad', etiqueta: '¿Cómo vas a ayunar?', tipo: 'select', opciones: MODALIDADES },
      { nombre: 'oculto', etiqueta: 'Ayunar en privado (no mostrar mi nombre en la lista)', tipo: 'checkbox', ayuda: '«Y tu Padre que ve en lo secreto te recompensará en público.» Mateo 6:18' }
    ],
    valores: actual || { modalidad: a.tipo === 'libre' ? 'parcial' : a.tipo, oculto: false },
    boton: actual ? 'Guardar' : 'Me uno',
    extraHtml: `<p class="texto-2" style="font-size:.8rem">${esc(AVISO_SALUD)}</p>`,
    alEnviar: async (d) => {
      try {
        if (actual) {
          await db.update('ayunantes', actual.id, { modalidad: d.modalidad, oculto: !!d.oculto, nombre: d.oculto ? '' : miNombre() });
          toast('Guardado');
        } else {
          await db.set('ayunantes', `${a.id}_${uid()}`, { ayunoId: a.id, uid: uid(), nombre: d.oculto ? '' : miNombre(), oculto: !!d.oculto, modalidad: d.modalidad, dias: [], fecha: a.fechaFin, creado: Date.now() });
          toast('¡Te uniste al ayuno! Dios te fortalezca.');
          notificar('Te uniste al ayuno', `${a.titulo}: desde el ${fmtFecha(a.fechaInicio, { corto: true })} a las ${a.horaInicio} h`, { ruta: '#/ayunos/' + a.id });
        }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}
