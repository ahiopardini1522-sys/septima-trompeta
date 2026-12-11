// Asistencia con código, inscripción a eventos y hermanos ausentes
import { db, mensajeError, MODO } from '../data.js';
import { datos, uid, puede, esLider, miNombre, nombreCompleto, usuarioPorId } from '../store.js';
import { $, $$, esc, icono, formulario, confirmar, toast, hoyISO, sumarDias, fmtFecha } from '../ui.js';
import { seccionesEvento, opcionesMiembros } from './comun.js';
import { notificar } from '../notificaciones.js';

const presenciasDe = (id) => datos.presencias.filter(p => p.eventoId === id);
const inscriptosDe = (id) => datos.inscriptos.filter(p => p.eventoId === id).sort((a, b) => (a.creado || 0) - (b.creado || 0));

// ---------- Asistencia con código ----------
// El líder abre el código en el culto; cada hermano lo escribe en su teléfono.
seccionesEvento.push({
  claves: ['presencias'],
  html: (e) => {
    const hoy = hoyISO();
    const esHoy = e.fecha === hoy || e.fecha === sumarDias(hoy, -1);
    const estuve = datos.presencias.some(p => p.eventoId === e.id && p.uid === uid());
    const ps = presenciasDe(e.id);
    if (e.estado === 'cancelado') return '';
    let h = '';
    if (esHoy && !estuve) h += `<div class="tarjeta" style="border-color:var(--oro)"><h3>¿Estás en esta actividad?</h3>
      <p class="texto-2" style="margin:0 0 10px">Escribí el código de 4 números que muestra el encargado.</p>
      <button class="btn oro bloque" data-pres="marcar">${icono('check')} Registrar que estuve</button></div>`;
    if (estuve) h += `<p><span class="insignia verde">${icono('check', 'width="13" height="13"')} Registraste tu asistencia</span></p>`;
    if (puede('eventos') && (esHoy || ps.length)) h += `<div class="tarjeta"><div class="tarjeta-titulo"><h3>Asistencia real</h3><span class="insignia verde">${ps.length} presentes</span></div>
      ${esHoy ? `<div class="acciones" style="margin-top:0"><button class="btn chico" data-pres="codigo">${icono('candado')} Mostrar código</button><button class="btn sec chico" data-pres="manual">Marcar a un hermano</button></div>` : ''}
      ${ps.length ? `<div class="personas" style="margin-top:10px">${ps.map(p => `<span class="persona"><span class="avatar chico">${esc((p.nombre || '?')[0])}</span>${esc(p.nombre)}</span>`).join('')}</div>` : ''}</div>`;
    return h;
  },
  conectar: (r, e) => {
    const b = (k, f) => { const x = $(`[data-pres="${k}"]`, r); if (x) x.onclick = f; };
    b('marcar', () => formulario({
      titulo: 'Registrar asistencia',
      campos: [{ nombre: 'codigo', etiqueta: 'Código de 4 números', tipo: 'tel', requerido: true, ph: '0000' }],
      boton: 'Registrar',
      alEnviar: async (d) => {
        const c = (d.codigo || '').replace(/\D/g, '');
        if (c.length !== 4) throw new Error('El código tiene 4 números.');
        if (MODO === 'local') { // en Firebase lo verifican las reglas del servidor
          const k = await db.get('codigos', e.id);
          if (!k || k.codigo !== c || k.hasta < Date.now()) throw new Error('El código no es correcto o ya venció. Pedíselo de nuevo al encargado.');
        }
        try {
          await db.set('presencias', `${e.id}_${uid()}`, { eventoId: e.id, uid: uid(), nombre: miNombre(), fecha: e.fecha, codigo: c, creado: Date.now() });
          toast('¡Gracias! Quedó registrada tu asistencia.');
        } catch (er) {
          throw new Error(er.code === 'permission-denied' ? 'El código no es correcto o ya venció. Pedíselo de nuevo al encargado.' : mensajeError(er));
        }
      }
    }));
    b('codigo', async () => {
      const codigo = String(Math.floor(1000 + Math.random() * 9000));
      try {
        await db.set('codigos', e.id, { codigo, hasta: Date.now() + 3 * 3600000, eventoId: e.id });
        mostrarCodigo(e, codigo);
      } catch (er) { toast(mensajeError(er), 'error'); }
    });
    b('manual', () => {
      const ya = new Set(presenciasDe(e.id).map(p => p.uid));
      formulario({
        titulo: 'Marcar presente',
        campos: [{ nombre: 'persona', etiqueta: 'Hermano', tipo: 'select', opciones: opcionesMiembros('Elegí un hermano').filter(([id]) => !ya.has(id)), requerido: true }],
        boton: 'Marcar presente',
        alEnviar: async (d) => {
          const u = usuarioPorId(d.persona); if (!u) throw new Error('Elegí un hermano.');
          try { await db.set('presencias', `${e.id}_${u.id}`, { eventoId: e.id, uid: u.id, nombre: nombreCompleto(u), fecha: e.fecha, codigo: 'manual', marcadoPor: uid(), creado: Date.now() }); toast('Marcado presente'); }
          catch (er) { throw new Error(mensajeError(er)); }
        }
      });
    });
  }
});

function mostrarCodigo(e, codigo) {
  const capa = document.createElement('div');
  capa.className = 'proyector-capa';
  capa.innerHTML = `<div class="proyector-codigo"><p>${esc(e.titulo)}</p><span>Código de asistencia</span><b>${codigo}</b><small>Abrí la actividad en la app y tocá «Registrar que estuve». Vale por 3 horas.</small><button class="btn sec">Cerrar</button></div>`;
  document.body.appendChild(capa);
  $('button', capa).onclick = () => capa.remove();
}

// ---------- Inscripción a eventos especiales ----------
seccionesEvento.push({
  claves: ['inscriptos'],
  html: (e) => {
    if (!e.inscripcion) return '';
    const ins = inscriptosDe(e.id);
    const mia = ins.find(i => i.uid === uid());
    const cupo = Number(e.cupo) || 0;
    const lleno = cupo && ins.length >= cupo;
    const abierta = e.estado !== 'cancelado' && e.fecha >= hoyISO();
    return `<div class="tarjeta" style="border-color:var(--oro)">
      <div class="tarjeta-titulo"><h3>Inscripción</h3><span class="insignia ${lleno ? 'rojo' : 'oro'}">${ins.length}${cupo ? ' de ' + cupo : ''} inscriptos</span></div>
      ${e.requisitos ? `<p class="pre texto-2" style="margin:0 0 10px">${esc(e.requisitos)}</p>` : ''}
      ${mia ? `<p style="margin:0 0 8px"><span class="insignia verde">Estás inscripto</span>${mia.nota ? ` <span class="texto-2">Nota: ${esc(mia.nota)}</span>` : ''}</p>
        ${abierta ? '<div class="acciones" style="margin-top:0"><button class="btn sec chico" data-ins="nota">Agregar nota</button><button class="btn sec chico" data-ins="baja">Cancelar mi inscripción</button></div>' : ''}`
        : abierta ? (lleno ? '<p class="texto-2">El cupo está completo.</p>' : '<button class="btn oro bloque" data-ins="alta">Inscribirme</button>') : ''}
      ${esLider() && ins.length ? `<div class="separador"></div><b>Lista de inscriptos</b>
        <ol style="margin:8px 0 0;padding-left:20px">${ins.map(i => `<li>${esc(i.nombre)}${i.nota ? ` <span class="texto-2">(${esc(i.nota)})</span>` : ''}</li>`).join('')}</ol>
        <div class="acciones"><button class="btn sec chico" data-ins="copiar">${icono('copiar')} Compartir lista</button></div>` : ''}
    </div>`;
  },
  conectar: (r, e) => {
    const b = (k, f) => { const x = $(`[data-ins="${k}"]`, r); if (x) x.onclick = f; };
    const nota = (actual) => formulario({
      titulo: actual ? 'Mi nota' : 'Inscribirme',
      campos: [{ nombre: 'nota', etiqueta: 'Nota para los organizadores (opcional)', tipo: 'textarea', filas: 3, ph: 'Ej.: voy con mis 2 hijos, soy celíaco…' }],
      valores: { nota: actual?.nota || '' },
      boton: actual ? 'Guardar' : 'Inscribirme',
      alEnviar: async (d) => {
        try {
          if (actual) { await db.update('inscriptos', actual.id, { nota: d.nota }); toast('Nota guardada'); return; }
          const cupo = Number(e.cupo) || 0;
          if (cupo && inscriptosDe(e.id).length >= cupo) throw new Error('El cupo ya está completo.');
          await db.set('inscriptos', `${e.id}_${uid()}`, { eventoId: e.id, uid: uid(), nombre: miNombre(), nota: d.nota, fecha: e.fecha, creado: Date.now() });
          toast('¡Te inscribiste!');
          notificar('Inscripción confirmada', `${e.titulo}: ${fmtFecha(e.fecha)} a las ${e.horaInicio} h`, { ruta: '#/reuniones/' + e.id });
        } catch (er) { throw new Error(er.message && !er.code ? er.message : mensajeError(er)); }
      }
    });
    b('alta', () => nota(null));
    b('nota', () => nota(inscriptosDe(e.id).find(i => i.uid === uid())));
    b('baja', async () => {
      if (!await confirmar('¿Cancelar tu inscripción?', { ok: 'Cancelar inscripción' })) return;
      try { await db.remove('inscriptos', `${e.id}_${uid()}`); toast('Inscripción cancelada'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    b('copiar', () => import('../ui.js').then(u => u.compartirTexto(`${e.titulo} — inscriptos (${inscriptosDe(e.id).length})\n\n` + inscriptosDe(e.id).map((i, n) => `${n + 1}. ${i.nombre}${i.nota ? ' (' + i.nota + ')' : ''}`).join('\n'))));
  }
});

// ---------- Hermanos que no vienen hace un tiempo ----------
// Sólo cuenta actividades en las que se tomó asistencia con código o manual.
export function hermanosAusentes(semanas = 3) {
  const desde = sumarDias(hoyISO(), -7 * semanas);
  const conAsistencia = new Set(datos.presencias.filter(p => p.fecha >= desde).map(p => p.eventoId));
  if (!conAsistencia.size) return { tomadas: 0, lista: [] };
  const vinieron = new Set(datos.presencias.filter(p => p.fecha >= desde).map(p => p.uid));
  const ultima = (id) => datos.presencias.filter(p => p.uid === id).map(p => p.fecha).sort().pop() || null;
  const lista = datos.usuarios.filter(u => u.estado === 'activo' && !vinieron.has(u.id))
    .map(u => ({ u, ultima: ultima(u.id) }))
    .sort((a, b) => (a.ultima || '').localeCompare(b.ultima || ''));
  return { tomadas: conAsistencia.size, lista };
}
