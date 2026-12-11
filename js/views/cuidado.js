// Cuidado pastoral: visitas y nuevos creyentes, pedidos de visita o cita
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, miNombre, nombreCompleto, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, relativo, fmtFecha, hoyISO, vacio, abrirExterno } from '../ui.js';
import { opcionesMiembros } from './comun.js';

// ======================= Visitas y nuevos creyentes =======================
const ESTADOS_VISITA = [
  ['nuevo', 'Primera visita'],
  ['seguimiento', 'En seguimiento'],
  ['integrado', 'Integrado a la iglesia'],
  ['pausa', 'No continúa por ahora']
];
const nombreEstado = (e) => (ESTADOS_VISITA.find(x => x[0] === e) || [, e])[1];

export function vistaVisitas(ctx) {
  if (!puede('oracion')) { ctx.el.innerHTML = `<div class="tarjeta">${vacio('Esta sección es para el equipo pastoral.', 'candado')}</div>`; return; }
  ctx.fab('mas', 'Registrar visita', () => formularioVisita());
  let filtro = 'activos'; let lista = null;
  const dibujar = () => {
    if (!lista) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    let l = lista.slice();
    if (filtro === 'activos') l = l.filter(v => v.estado === 'nuevo' || v.estado === 'seguimiento');
    else if (filtro !== 'todos') l = l.filter(v => v.estado === filtro);
    l.sort((a, b) => (b.fechaVisita || '').localeCompare(a.fechaVisita || ''));
    const sinContacto = lista.filter(v => (v.estado === 'nuevo' || v.estado === 'seguimiento') && Date.now() - (v.ultimoContacto || v.creado || 0) > 14 * 86400000).length;
    ctx.el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">Personas que visitaron la iglesia o recibieron a Cristo. Sólo lo ve el equipo pastoral.</p>
      ${sinContacto ? `<div class="versiculo"><b>${sinContacto} persona${sinContacto > 1 ? 's' : ''}</b> en seguimiento sin contacto hace más de 2 semanas.</div>` : ''}
      <div class="chips">${[['activos', 'En seguimiento'], ['integrado', 'Integrados'], ['pausa', 'No continúan'], ['todos', 'Todos']].map(([k, t]) => `<button class="chip ${filtro === k ? 'activo' : ''}" data-f="${k}">${t}</button>`).join('')}</div>
      <div class="grupo">${l.length ? l.map(v => `<div class="item" data-v="${esc(v.id)}">
        <div class="avatar">${esc((v.nombre || '?')[0])}</div>
        <div class="cuerpo"><b>${esc(v.nombre)}</b>
          <div class="meta"><span>${esc(nombreEstado(v.estado))}</span>${v.acompananteNombre ? `<span>${icono('usuario')}${esc(v.acompananteNombre)}</span>` : '<span style="color:var(--rojo)">Sin acompañante</span>'}</div>
          <div class="meta"><span>Visitó: ${esc(fmtFecha(v.fechaVisita, { corto: true }))}</span><span>Último contacto: ${esc(v.ultimoContacto ? relativo(v.ultimoContacto) : 'ninguno')}</span></div>
        </div></div>`).join('') : vacio('No hay personas en esta lista.', 'personas')}</div>`;
    $$('[data-f]', ctx.el).forEach(b => b.onclick = () => { filtro = b.dataset.f; dibujar(); });
    $$('[data-v]', ctx.el).forEach(x => x.onclick = () => fichaVisita(lista.find(v => v.id === x.dataset.v)));
  };
  dibujar();
  return db.watch('visitas', { orderBy: ['creado', 'desc'], limit: 300 }, l => { lista = l; dibujar(); }, e => { ctx.el.innerHTML = `<div class="tarjeta">${esc(mensajeError(e))}</div>`; });
}

function formularioVisita(v = null) {
  const nuevo = !v;
  formulario({
    titulo: nuevo ? 'Registrar visita' : 'Editar datos',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre y apellido', requerido: true },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
      { nombre: 'fechaVisita', etiqueta: 'Fecha de la visita', tipo: 'date', requerido: true },
      { nombre: 'invitadoPor', etiqueta: '¿Quién lo invitó?', ph: 'Nombre del hermano o «por su cuenta»' },
      { nombre: 'barrio', etiqueta: 'Barrio o zona' },
      { nombre: 'decision', etiqueta: 'Recibió a Cristo', tipo: 'checkbox' },
      { nombre: 'acompananteId', etiqueta: 'Hermano que lo acompaña', tipo: 'select', opciones: opcionesMiembros('Sin asignar todavía') },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: ESTADOS_VISITA },
      { nombre: 'pedido', etiqueta: 'Necesidades o pedido de oración', tipo: 'textarea', filas: 3 }
    ],
    valores: v || { fechaVisita: hoyISO(), estado: 'nuevo' },
    boton: nuevo ? 'Registrar' : 'Guardar',
    alEnviar: async (d) => {
      const a = usuarioPorId(d.acompananteId);
      const data = { ...d, acompananteNombre: a ? nombreCompleto(a) : '', actualizado: Date.now() };
      try {
        if (nuevo) await db.add('visitas', { ...data, notas: [], creadoPor: uid(), creado: Date.now(), ultimoContacto: 0 });
        else await db.update('visitas', v.id, data);
        toast(nuevo ? 'Visita registrada' : 'Datos guardados');
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

function fichaVisita(v) {
  if (!v) return;
  const tel = (v.telefono || '').replace(/[^\d+]/g, '');
  const m = modal({
    titulo: v.nombre,
    cuerpo: `<p><span class="insignia oro">${esc(nombreEstado(v.estado))}</span> ${v.decision ? '<span class="insignia verde">Recibió a Cristo</span>' : ''}</p>
      <div class="menu-lista">
        <div style="padding:12px 16px;border-bottom:1px solid var(--linea)"><small class="texto-2">Visitó</small><div><b>${esc(fmtFecha(v.fechaVisita))}</b></div></div>
        <div style="padding:12px 16px;border-bottom:1px solid var(--linea)"><small class="texto-2">Lo invitó</small><div><b>${esc(v.invitadoPor || '—')}</b></div></div>
        <div style="padding:12px 16px;border-bottom:1px solid var(--linea)"><small class="texto-2">Acompañante</small><div><b>${esc(v.acompananteNombre || 'Sin asignar')}</b></div></div>
        <div style="padding:12px 16px"><small class="texto-2">Barrio</small><div><b>${esc(v.barrio || '—')}</b></div></div>
      </div>
      ${v.pedido ? `<div class="versiculo"><div class="etiqueta">Necesidades</div><p class="pre" style="margin:4px 0 0">${esc(v.pedido)}</p></div>` : ''}
      ${tel ? `<div class="acciones" style="margin-top:0"><a class="btn sec chico" href="tel:${esc(tel)}">${icono('telefono')} Llamar</a><button class="btn sec chico" data-x="wa">WhatsApp</button></div>` : ''}
      <h3 class="mt">Historial de contacto</h3>
      <div class="grupo">${(v.notas || []).slice().reverse().map(n => `<div class="item" style="cursor:default"><div class="cuerpo"><div class="pre">${esc(n.texto)}</div><div class="meta"><span>${esc(n.autor)}</span><span>${esc(relativo(n.fecha))}</span></div></div></div>`).join('') || vacio('Todavía no hay contactos registrados.', 'telefono')}</div>
      <div class="acciones">
        <button class="btn oro chico" data-x="nota">${icono('mas')} Registrar contacto</button>
        <button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
        <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>
      </div>`
  });
  const b = (k, f) => { const x = $(`[data-x="${k}"]`, m.el); if (x) x.onclick = f; };
  b('wa', () => abrirExterno('https://wa.me/' + tel.replace('+', '')));
  b('editar', () => { m.cerrar(); setTimeout(() => formularioVisita(v), 200); });
  b('nota', () => { m.cerrar(); setTimeout(() => formulario({
    titulo: 'Registrar contacto',
    campos: [{ nombre: 'texto', etiqueta: '¿Qué hablaron o hicieron?', tipo: 'textarea', requerido: true, ph: 'Ej.: Lo llamé, vendrá el domingo con su esposa.' }],
    boton: 'Guardar',
    alEnviar: async (d) => {
      const ahora = Date.now();
      try { await db.update('visitas', v.id, { notas: [...(v.notas || []), { texto: d.texto, autor: miNombre(), fecha: ahora }], ultimoContacto: ahora, estado: v.estado === 'nuevo' ? 'seguimiento' : v.estado }); toast('Contacto registrado'); }
      catch (er) { throw new Error(mensajeError(er)); }
    }
  }), 200); });
  b('borrar', async () => {
    if (!await confirmar(`¿Eliminar la ficha de ${v.nombre}?`, { ok: 'Eliminar', peligro: true })) return;
    try { await db.remove('visitas', v.id); toast('Ficha eliminada'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); }
  });
}

// ======================= Pedir visita o cita con el pastor =======================
const TIPOS_SOLICITUD = [
  ['visita', 'Quiero que me visiten'],
  ['cita', 'Quiero hablar con el pastor'],
  ['consejeria', 'Necesito consejería'],
  ['oracion', 'Necesito oración en persona'],
  ['otro', 'Otro motivo']
];
const nombreSolicitud = (t) => (TIPOS_SOLICITUD.find(x => x[0] === t) || [, t])[1];
const ESTADOS_SOL = { pendiente: ['Pendiente', 'oro'], agendada: ['Agendada', 'azul'], realizada: ['Realizada', 'verde'] };

export function vistaCitas(ctx) {
  const pastoral = puede('oracion');
  ctx.fab('mas', 'Pedir visita o cita', () => formularioSolicitud());
  let ver = pastoral ? 'pendiente' : 'mias';
  const dibujar = () => {
    let l = datos.solicitudes.slice().sort((a, b) => (b.creado || 0) - (a.creado || 0));
    if (ver === 'mias') l = l.filter(s => s.uid === uid());
    else if (ver !== 'todas') l = l.filter(s => s.estado === ver);
    ctx.el.innerHTML = `
      <div class="tarjeta"><h3>¿Necesitás hablar con alguien?</h3>
        <p class="texto-2" style="margin:0 0 12px">Tu pedido llega sólo a los pastores. Nadie más lo ve.</p>
        <button class="btn oro bloque" id="pedir">${icono('usuario')} Pedir visita o cita</button></div>
      ${pastoral ? `<div class="chips">${[['pendiente', 'Pendientes'], ['agendada', 'Agendadas'], ['realizada', 'Realizadas'], ['todas', 'Todas'], ['mias', 'Mías']].map(([k, t]) => `<button class="chip ${ver === k ? 'activo' : ''}" data-f="${k}">${t}</button>`).join('')}</div>` : '<h3>Mis pedidos</h3>'}
      <div class="grupo">${!listo('solicitudes') ? '<div class="cargando"></div>' : l.length ? l.map(s => {
        const [txt, cls] = ESTADOS_SOL[s.estado] || ['', ''];
        return `<div class="item" data-s="${esc(s.id)}"><div class="acceso"><span class="ic">${icono(s.tipo === 'visita' ? 'inicio' : 'usuario')}</span></div>
          <div class="cuerpo"><b>${esc(nombreSolicitud(s.tipo))}</b>
            <div class="meta">${pastoral && s.uid !== uid() ? `<span>${esc(s.nombre)}</span>` : ''}<span>${esc(relativo(s.creado))}</span><span class="insignia ${cls}">${txt}</span></div>
            ${s.respuesta ? `<div class="texto-2" style="font-size:.86rem;margin-top:4px">Respuesta: ${esc(s.respuesta)}</div>` : ''}</div></div>`;
      }).join('') : vacio(ver === 'mias' ? 'No hiciste pedidos todavía.' : 'No hay pedidos en esta lista.', 'usuario')}</div>`;
    $('#pedir', ctx.el).onclick = () => formularioSolicitud();
    $$('[data-f]', ctx.el).forEach(b => b.onclick = () => { ver = b.dataset.f; dibujar(); });
    $$('[data-s]', ctx.el).forEach(x => x.onclick = () => fichaSolicitud(datos.solicitudes.find(s => s.id === x.dataset.s)));
  };
  dibujar();
  return alCambiar('solicitudes', dibujar);
}

function formularioSolicitud() {
  formulario({
    titulo: 'Pedir visita o cita',
    campos: [
      { nombre: 'tipo', etiqueta: '¿Qué necesitás?', tipo: 'select', opciones: TIPOS_SOLICITUD },
      { nombre: 'motivo', etiqueta: 'Contanos brevemente (opcional)', tipo: 'textarea', filas: 4 },
      { nombre: 'preferencia', etiqueta: '¿Qué días y horarios te quedan bien?', ph: 'Ej.: martes o jueves por la tarde' },
      { nombre: 'telefono', etiqueta: 'Teléfono para contactarte', tipo: 'tel' }
    ],
    valores: { tipo: 'cita' },
    boton: 'Enviar a los pastores',
    alEnviar: async (d) => {
      try { await db.add('solicitudes', { ...d, uid: uid(), nombre: miNombre(), estado: 'pendiente', respuesta: '', creado: Date.now(), actualizado: Date.now() }); toast('Pedido enviado. Un pastor se va a comunicar con vos.'); }
      catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

function fichaSolicitud(s) {
  if (!s) return;
  const pastoral = puede('oracion');
  const tel = (s.telefono || '').replace(/[^\d+]/g, '');
  const m = modal({
    titulo: nombreSolicitud(s.tipo),
    cuerpo: `<p><b>${esc(s.nombre)}</b> · <span class="texto-2">${esc(relativo(s.creado))}</span></p>
      ${s.motivo ? `<div class="tarjeta"><p class="pre" style="margin:0">${esc(s.motivo)}</p></div>` : ''}
      ${s.preferencia ? `<p><span class="texto-2">Prefiere:</span> ${esc(s.preferencia)}</p>` : ''}
      ${s.respuesta ? `<div class="versiculo"><div class="etiqueta">Respuesta del pastor</div><p class="pre" style="margin:4px 0 0">${esc(s.respuesta)}</p></div>` : ''}
      <div class="acciones">
        ${pastoral && tel ? `<a class="btn sec chico" href="tel:${esc(tel)}">${icono('telefono')} Llamar</a><button class="btn sec chico" data-x="wa">WhatsApp</button>` : ''}
        ${pastoral ? `<button class="btn oro chico" data-x="responder">${icono('editar')} Responder / cambiar estado</button>` : ''}
        ${s.uid === uid() || pastoral ? `<button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
      </div>`
  });
  const b = (k, f) => { const x = $(`[data-x="${k}"]`, m.el); if (x) x.onclick = f; };
  b('wa', () => abrirExterno('https://wa.me/' + tel.replace('+', '')));
  b('responder', () => { m.cerrar(); setTimeout(() => formulario({
    titulo: 'Responder',
    campos: [
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: Object.entries(ESTADOS_SOL).map(([k, [t]]) => [k, t]) },
      { nombre: 'respuesta', etiqueta: 'Mensaje para el hermano', tipo: 'textarea', ph: 'Ej.: Te visitamos el jueves a las 18 h.' }
    ],
    valores: s,
    alEnviar: async (d) => {
      try { await db.update('solicitudes', s.id, { ...d, actualizado: Date.now(), atendidoPor: miNombre() }); toast('Guardado'); }
      catch (er) { throw new Error(mensajeError(er)); }
    }
  }), 200); });
  b('borrar', async () => {
    if (!await confirmar('¿Eliminar este pedido?', { ok: 'Eliminar', peligro: true })) return;
    try { await db.remove('solicitudes', s.id); toast('Pedido eliminado'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); }
  });
}
