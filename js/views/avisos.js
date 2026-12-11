// Avisos y comunicados
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, esAdmin, miNombre, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, relativo, vacio, compartirTexto } from '../ui.js';

export const CATEGORIAS = [
  ['general', 'Aviso general'],
  ['horarios', 'Cambio de horario'],
  ['anuncio', 'Anuncio importante'],
  ['actividad', 'Nueva actividad'],
  ['pastoral', 'Comunicado pastoral']
];
const nombreCat = (c) => (CATEGORIAS.find(x => x[0] === c) || [, 'Aviso'])[1];
const puedeEditar = (a) => esAdmin() || (puede('avisos') && a.autorId === uid());

export default function vistaAvisos(ctx) {
  let cat = 'todos';
  if (puede('avisos')) ctx.fab('mas', 'Publicar aviso', () => formularioAviso());
  const dibujar = () => {
    let lista = [...datos.avisos];
    if (cat !== 'todos') lista = lista.filter(a => a.categoria === cat);
    lista.sort((a, b) => (b.fijado ? 1 : 0) - (a.fijado ? 1 : 0) || (b.creado || 0) - (a.creado || 0));
    ctx.el.innerHTML = `
      <div class="chips">${[['todos', 'Todos'], ...CATEGORIAS].map(([k, t]) => `<button class="chip ${cat === k ? 'activo' : ''}" data-c="${k}">${esc(t)}</button>`).join('')}</div>
      ${!listo('avisos') ? '<div class="cargando"></div>' : lista.length ? lista.map(a => `
        <div class="tarjeta pulsable" data-a="${esc(a.id)}" ${a.importante ? 'style="border-color:rgba(192,57,43,.45)"' : ''}>
          <div class="tarjeta-titulo"><span class="insignia ${a.importante ? 'rojo' : 'oro'}">${a.importante ? 'Importante · ' : ''}${esc(nombreCat(a.categoria))}</span>${a.fijado ? `<span class="texto-2">${icono('fijar', 'width="16" height="16"')}</span>` : ''}</div>
          <h3>${esc(a.titulo)}</h3>
          <p class="pre" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(a.cuerpo)}</p>
          <small class="texto-2">${esc(a.autorNombre || '')} · ${esc(relativo(a.creado))}</small>
        </div>`).join('') : `<div class="tarjeta">${vacio('No hay avisos publicados.', 'megafono')}</div>`}`;
    $$('[data-c]', ctx.el).forEach(b => b.onclick = () => { cat = b.dataset.c; dibujar(); });
    $$('[data-a]', ctx.el).forEach(el => el.onclick = () => detalleAviso(el.dataset.a));
  };
  dibujar();
  return alCambiar('avisos', dibujar);
}

export function detalleAviso(id) {
  const a = datos.avisos.find(x => x.id === id); if (!a) return;
  const m = modal({
    titulo: 'Aviso',
    cuerpo: `<span class="insignia ${a.importante ? 'rojo' : 'oro'}">${a.importante ? 'Importante · ' : ''}${esc(nombreCat(a.categoria))}</span>
      <h2 style="margin-top:10px">${esc(a.titulo)}</h2>
      <p class="pre">${esc(a.cuerpo)}</p>
      <small class="texto-2">Publicado por ${esc(a.autorNombre || '')} · ${esc(relativo(a.creado))}</small>
      <div class="acciones">
        <button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
        ${puedeEditar(a) ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
        <button class="btn sec chico" data-x="fijar">${icono('fijar')} ${a.fijado ? 'Desfijar' : 'Fijar arriba'}</button>
        <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
      </div>`
  });
  const acc = (x, f) => { const b = $(`[data-x="${x}"]`, m.el); if (b) b.onclick = f; };
  acc('compartir', () => compartirTexto(`📣 ${a.titulo}\n\n${a.cuerpo}\n\nLa Séptima Trompeta`, 'Compartir aviso', { etiqueta: 'Aviso', titulo: a.titulo, cuerpo: a.cuerpo }));
  acc('editar', () => { m.cerrar(); setTimeout(() => formularioAviso(a), 200); });
  acc('fijar', async () => {
    try { await db.update('avisos', a.id, { fijado: !a.fijado }); toast(a.fijado ? 'Aviso desfijado' : 'Aviso fijado arriba'); m.cerrar(); }
    catch (er) { toast(mensajeError(er), 'error'); }
  });
  acc('borrar', async () => {
    if (!await confirmar('¿Eliminar este aviso?', { ok: 'Eliminar', peligro: true })) return;
    try { await db.remove('avisos', a.id); toast('Aviso eliminado'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); }
  });
}

export function formularioAviso(a = null) {
  const nuevo = !a;
  formulario({
    titulo: nuevo ? 'Publicar aviso' : 'Editar aviso',
    campos: [
      { nombre: 'categoria', etiqueta: 'Categoría', tipo: 'select', opciones: CATEGORIAS },
      { nombre: 'titulo', etiqueta: 'Título', requerido: true },
      { nombre: 'cuerpo', etiqueta: 'Mensaje', tipo: 'textarea', requerido: true },
      { nombre: 'importante', etiqueta: 'Marcar como IMPORTANTE (se destaca y notifica a todos)', tipo: 'checkbox' },
      { nombre: 'fijado', etiqueta: 'Fijar arriba de todo', tipo: 'checkbox' }
    ],
    valores: a || { categoria: 'general' },
    boton: nuevo ? 'Publicar' : 'Guardar',
    alEnviar: async (d) => {
      try {
        if (nuevo) { await db.add('avisos', { ...d, autorId: uid(), autorNombre: miNombre(), creado: Date.now(), actualizado: Date.now() }); toast('Aviso publicado'); }
        else { await db.update('avisos', a.id, { ...d, actualizado: Date.now() }); toast('Aviso actualizado'); }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}
