// Pedidos de oración y testimonios
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, esAdmin, miNombre, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, formulario, confirmar, toast, relativo, avatar, vacio, compartirTexto } from '../ui.js';

let pestanaGuardada = 'pedido';

export default function vistaOracion(ctx) {
  let pestana = pestanaGuardada;
  let filtro = 'activos';
  ctx.fab('mas', 'Nuevo pedido de oración', () => formularioPedido(null, pestana === 'testimonio' ? 'testimonio' : 'pedido'));
  const dibujar = () => {
    const todos = [
      ...datos.oracion.map(p => ({ ...p, _col: 'oracion' })),
      ...datos.oracion_privada.map(p => ({ ...p, _col: 'oracion_privada' }))
    ];
    let lista;
    if (pestana === 'privados') lista = todos.filter(p => p._col === 'oracion_privada');
    else lista = todos.filter(p => p._col === 'oracion' && (p.tipo || 'pedido') === pestana);
    if (pestana !== 'testimonio') {
      if (filtro === 'activos') lista = lista.filter(p => !p.respondido);
      if (filtro === 'respondidos') lista = lista.filter(p => p.respondido);
    }
    if (filtro === 'mios') lista = lista.filter(p => p.autorId === uid());
    lista.sort((a, b) => (b.creado || 0) - (a.creado || 0));
    const hayPrivados = datos.oracion_privada.length > 0 || puede('oracion');
    ctx.el.innerHTML = `
      <div class="chips" style="padding-bottom:14px">
        <a class="chip" href="#/cadena" style="text-decoration:none">${icono('reloj', 'width="14" height="14" style="vertical-align:-2px"')} Cadena de oración</a>
        <a class="chip" href="#/diario" style="text-decoration:none">${icono('candado', 'width="14" height="14" style="vertical-align:-2px"')} Mi diario</a>
        <a class="chip" href="#/citas" style="text-decoration:none">${icono('usuario', 'width="14" height="14" style="vertical-align:-2px"')} Pedir visita o cita</a>
        <a class="chip" href="#/ayuda" style="text-decoration:none">${icono('corazon', 'width="14" height="14" style="vertical-align:-2px"')} Ayuda práctica</a>
      </div>
      <div class="pestanas">
        <button data-pe="pedido" class="${pestana === 'pedido' ? 'activo' : ''}">Pedidos</button>
        <button data-pe="testimonio" class="${pestana === 'testimonio' ? 'activo' : ''}">Testimonios</button>
        ${hayPrivados ? `<button data-pe="privados" class="${pestana === 'privados' ? 'activo' : ''}">${icono('candado', 'width="14" height="14"')} Privados</button>` : ''}
      </div>
      ${pestana === 'privados' ? `<p class="texto-2" style="font-size:.85rem">${puede('oracion') ? 'Pedidos reservados: sólo los ven quienes los publicaron y los pastores y líderes autorizados.' : 'Tus pedidos reservados: sólo los ven los pastores y líderes autorizados.'}</p>` : ''}
      <div class="chips">
        ${pestana !== 'testimonio' ? `<button class="chip ${filtro === 'activos' ? 'activo' : ''}" data-f="activos">En oración</button>
        <button class="chip ${filtro === 'respondidos' ? 'activo' : ''}" data-f="respondidos">Respondidos</button>` : `<button class="chip ${filtro !== 'mios' ? 'activo' : ''}" data-f="todos">Todos</button>`}
        <button class="chip ${filtro === 'mios' ? 'activo' : ''}" data-f="mios">Míos</button>
      </div>
      <div id="lista">${!listo('oracion') ? '<div class="cargando"></div>' : lista.length ? lista.map(tarjetaPedido).join('') :
        `<div class="tarjeta">${vacio(pestana === 'testimonio' ? 'Todavía no hay testimonios. ¡Compartí lo que Dios hizo en tu vida!' : 'No hay pedidos en esta sección.', 'oracion')}</div>`}</div>`;
    $$('[data-pe]', ctx.el).forEach(b => b.onclick = () => { pestana = pestanaGuardada = b.dataset.pe; filtro = pestana === 'testimonio' ? 'todos' : 'activos'; dibujar(); });
    $$('[data-f]', ctx.el).forEach(b => b.onclick = () => { filtro = b.dataset.f; dibujar(); });
    $$('[data-acc]', ctx.el).forEach(b => b.onclick = (e) => { e.stopPropagation(); accion(b.dataset.acc, b.dataset.col, b.dataset.id); });
  };
  dibujar();
  if (ctx.params[0] === 'nuevo') setTimeout(() => formularioPedido(null, 'pedido'), 60);
  return alCambiar(['oracion', 'oracion_privada', 'usuarios'], dibujar);
}

function tarjetaPedido(p) {
  const mio = p.autorId === uid();
  const autor = usuarioPorId(p.autorId);
  const orando = p.orando || [];
  const yoOro = orando.includes(uid());
  const moderar = mio || esAdmin() || puede('oracion');
  const testimonio = p.tipo === 'testimonio';
  const nombre = p.anonimo ? (mio ? 'Vos (anónimo)' : 'Un hermano/a') : (p.autorNombre || 'Hermano/a');
  return `<div class="tarjeta pedido ${p.respondido ? 'respondido' : ''}">
    <div class="autor">${p.anonimo ? '<div class="avatar">🙏</div>' : avatar(autor || { nombre: p.autorNombre })}
      <div style="flex:1;min-width:0"><b>${esc(nombre)}</b><small>${esc(relativo(p.creado))}${p._col === 'oracion_privada' ? ' · 🔒 privado' : ''}</small></div>
      ${testimonio ? '<span class="insignia oro">Testimonio</span>' : p.respondido ? '<span class="insignia verde">¡Respondido!</span>' : ''}
    </div>
    ${p.titulo ? `<h3>${esc(p.titulo)}</h3>` : ''}
    <p class="texto">${esc(p.texto)}</p>
    ${p.respondido && p.respuesta ? `<div class="versiculo" style="margin:8px 0;padding:10px 12px"><div class="etiqueta">Cómo respondió Dios</div><p class="pre" style="margin:4px 0 0">${esc(p.respuesta)}</p></div>` : ''}
    <div class="acciones" style="align-items:center">
      ${!testimonio ? `<button class="btn chico borde btn-orar ${yoOro ? 'activo' : ''}" data-acc="orar" data-col="${p._col}" data-id="${esc(p.id)}">${icono('oracion')} ${yoOro ? 'Estoy orando' : 'Oraré por esto'} · ${orando.length}</button>` :
        `<button class="btn chico borde btn-orar ${yoOro ? 'activo' : ''}" data-acc="orar" data-col="${p._col}" data-id="${esc(p.id)}">${icono('corazon')} ¡Gloria a Dios! · ${orando.length}</button>`}
      ${mio && !testimonio && !p.respondido ? `<button class="btn chico sec" data-acc="respondido" data-col="${p._col}" data-id="${esc(p.id)}">${icono('check')} Marcar respondido</button>` : ''}
      ${mio ? `<button class="btn-icono" data-acc="editar" data-col="${p._col}" data-id="${esc(p.id)}" aria-label="Editar">${icono('editar')}</button>` : ''}
      ${moderar ? `<button class="btn-icono" data-acc="borrar" data-col="${p._col}" data-id="${esc(p.id)}" aria-label="Eliminar">${icono('borrar')}</button>` : ''}
      ${p._col === 'oracion' ? `<button class="btn-icono" data-acc="compartir" data-col="${p._col}" data-id="${esc(p.id)}" aria-label="Compartir">${icono('compartir')}</button>` : ''}
    </div>
  </div>`;
}

const buscar = (col, id) => (col === 'oracion' ? datos.oracion : datos.oracion_privada).find(p => p.id === id);

async function accion(acc, col, id) {
  const p = buscar(col, id); if (!p) return;
  try {
    if (acc === 'orar') {
      const yo = uid();
      const ya = (p.orando || []).includes(yo);
      await db.update(col, id, { orando: ya ? db.quitar(yo) : db.union(yo) });
      if (!ya) toast(p.tipo === 'testimonio' ? '¡Amén!' : 'Gracias por acompañar en oración');
    } else if (acc === 'respondido') {
      formulario({
        titulo: '¡Pedido respondido!',
        campos: [{ nombre: 'respuesta', etiqueta: 'Contá cómo respondió Dios (opcional)', tipo: 'textarea' }],
        boton: 'Marcar como respondido',
        alEnviar: async (d) => {
          try { await db.update(col, id, { respondido: true, respuesta: d.respuesta, actualizado: Date.now() }); toast('¡Gloria a Dios!'); }
          catch (er) { throw new Error(mensajeError(er)); }
        }
      });
    } else if (acc === 'editar') {
      formularioPedido({ ...p, _col: col });
    } else if (acc === 'borrar') {
      if (!await confirmar('¿Eliminar esta publicación?', { ok: 'Eliminar', peligro: true })) return;
      await db.remove(col, id); toast('Publicación eliminada');
    } else if (acc === 'compartir') {
      compartirTexto(`🙏 Pedido de oración${p.titulo ? ': ' + p.titulo : ''}\n\n${p.texto}\n\nLa Séptima Trompeta`);
    }
  } catch (er) { toast(mensajeError(er), 'error'); }
}

export function formularioPedido(p = null, tipoInicial = 'pedido') {
  const nuevo = !p;
  formulario({
    titulo: nuevo ? (tipoInicial === 'testimonio' ? 'Compartir testimonio' : 'Nuevo pedido de oración') : 'Editar publicación',
    campos: [
      { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: [['pedido', 'Pedido de oración'], ['testimonio', 'Testimonio']] },
      { nombre: 'titulo', etiqueta: 'Título breve', ph: 'Ej.: Salud de mi mamá' },
      { nombre: 'texto', etiqueta: 'Escribí tu pedido o testimonio', tipo: 'textarea', requerido: true },
      { nombre: 'privacidad', etiqueta: '¿Quién puede verlo?', tipo: 'select', opciones: [['todos', 'Todos los hermanos de la iglesia'], ['privado', 'Sólo pastores y líderes autorizados (privado)']] },
      { nombre: 'anonimo', etiqueta: 'Publicar sin mostrar mi nombre', tipo: 'checkbox' }
    ],
    valores: p ? { ...p, privacidad: p._col === 'oracion_privada' ? 'privado' : 'todos' } : { tipo: tipoInicial, privacidad: 'todos' },
    boton: nuevo ? 'Publicar' : 'Guardar',
    alEnviar: async (d) => {
      const col = d.privacidad === 'privado' ? 'oracion_privada' : 'oracion';
      const datosP = { tipo: d.tipo, titulo: d.titulo, texto: d.texto, anonimo: !!d.anonimo, actualizado: Date.now() };
      try {
        if (nuevo) {
          await db.add(col, { ...datosP, autorId: uid(), autorNombre: miNombre(), respondido: false, respuesta: '', orando: [], creado: Date.now() });
          toast(col === 'oracion_privada' ? 'Pedido privado enviado a los pastores' : 'Publicado. ¡Estaremos orando!');
        } else if (col === p._col) {
          await db.update(col, p.id, datosP);
          toast('Cambios guardados');
        } else {
          // cambió la privacidad: se mueve de colección
          const { id, _col, ...resto } = p;
          await db.add(col, { ...resto, ...datosP });
          await db.remove(p._col, p.id);
          toast('Privacidad actualizada');
        }
        pestanaGuardada = col === 'oracion_privada' ? 'privados' : d.tipo;
        if (location.hash === '#/oracion') setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 200);
        else if (location.hash.startsWith('#/oracion')) location.hash = '#/oracion';
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}
