// Estudios bíblicos, reflexiones, versículos, enseñanzas y material
import { db, mensajeError } from '../data.js';
import { uid, puede, esAdmin, miNombre } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, relativo, vacio, compartirTexto } from '../ui.js';

export const TIPOS_ESTUDIO = [
  ['estudio', 'Estudio bíblico'],
  ['reflexion', 'Reflexión'],
  ['versiculo', 'Versículo'],
  ['ensenanza', 'Enseñanza'],
  ['material', 'Material de estudio']
];
const nombreTipo = (t) => (TIPOS_ESTUDIO.find(x => x[0] === t) || [, 'Contenido'])[1];
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const puedeEditar = (e) => esAdmin() || (puede('estudios') && e.autorId === uid());

export default function vistaEstudios(ctx) {
  let lista = null;
  let tipo = 'todos';
  let texto = '';
  if (puede('estudios')) ctx.fab('mas', 'Publicar contenido', () => formularioEstudio());
  ctx.el.innerHTML = `
    <div class="buscador">${icono('buscar')}<input class="entrada" id="q" type="search" placeholder="Buscar por título, tema, cita o autor…" autocomplete="off"></div>
    <div class="chips" id="chips"></div>
    <div id="lista" class="grupo"><div class="cargando"></div></div>`;
  const q = $('#q', ctx.el);
  q.addEventListener('input', () => { texto = q.value; dibujarLista(); });
  const dibujarChips = () => {
    $('#chips', ctx.el).innerHTML = [['todos', 'Todos'], ...TIPOS_ESTUDIO].map(([k, t]) => `<button class="chip ${tipo === k ? 'activo' : ''}" data-t="${k}">${esc(t)}</button>`).join('');
    $$('[data-t]', ctx.el).forEach(b => b.onclick = () => { tipo = b.dataset.t; dibujarChips(); dibujarLista(); });
  };
  const dibujarLista = () => {
    if (!lista) return;
    const t = sinTildes(texto).trim();
    let l = tipo === 'todos' ? lista : lista.filter(e => e.tipo === tipo);
    if (t) l = l.filter(e => t.split(/\s+/).every(p => sinTildes(`${e.titulo} ${e.referencia} ${e.contenido} ${e.autorNombre} ${e.etiquetas}`).includes(p)));
    const cont = $('#lista', ctx.el);
    cont.innerHTML = l.length ? l.map(e => `
      <div class="item" data-e="${esc(e.id)}">
        <div class="acceso" style="padding:0;border:0;background:none"><span class="ic">${icono(e.tipo === 'versiculo' ? 'estrella' : e.tipo === 'material' ? 'enlace' : 'libro')}</span></div>
        <div class="cuerpo"><b>${esc(e.titulo)}</b>
          <div class="meta"><span>${esc(nombreTipo(e.tipo))}</span>${e.referencia ? `<span>${esc(e.referencia)}</span>` : ''}<span>${esc(relativo(e.creado))}</span></div>
          <div class="texto-2" style="font-size:.86rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(e.contenido)}</div>
        </div></div>`).join('')
      : `<div class="tarjeta">${vacio(t ? 'No se encontraron resultados para tu búsqueda.' : 'Todavía no hay contenidos publicados.', 'libro')}</div>`;
    $$('[data-e]', cont).forEach(el => el.onclick = () => detalleEstudio(lista.find(x => x.id === el.dataset.e)));
  };
  dibujarChips();
  const off = db.watch('estudios', { orderBy: ['creado', 'desc'], limit: 300 }, (l) => { lista = l; dibujarLista(); },
    (e) => { $('#lista', ctx.el).innerHTML = `<div class="tarjeta">${esc(mensajeError(e))}</div>`; });
  return off;
}

function detalleEstudio(e) {
  if (!e) return;
  const m = modal({
    titulo: nombreTipo(e.tipo),
    cuerpo: `<h2>${esc(e.titulo)}</h2>
      ${e.referencia ? `<p><span class="insignia oro">${esc(e.referencia)}</span></p>` : ''}
      <div class="tarjeta"><p class="pre" style="margin:0;font-family:var(--serif);font-size:1.02rem;line-height:1.6">${esc(e.contenido)}</p></div>
      ${e.enlace ? `<a class="btn sec bloque" href="${esc(e.enlace)}" target="_blank" rel="noopener">${icono('enlace')} Abrir material / enlace</a>` : ''}
      <p class="texto-2 mt" style="font-size:.85rem">Publicado por ${esc(e.autorNombre || '')} · ${esc(relativo(e.creado))}</p>
      <div class="acciones">
        <button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
        ${puedeEditar(e) ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button>
        <button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}
      </div>`
  });
  const acc = (x, f) => { const b = $(`[data-x="${x}"]`, m.el); if (b) b.onclick = f; };
  acc('compartir', () => compartirTexto(`📖 ${e.titulo}${e.referencia ? ' (' + e.referencia + ')' : ''}\n\n${e.contenido}${e.enlace ? '\n\n' + e.enlace : ''}\n\nLa Séptima Trompeta`));
  acc('editar', () => { m.cerrar(); setTimeout(() => formularioEstudio(e), 200); });
  acc('borrar', async () => {
    if (!await confirmar('¿Eliminar este contenido?', { ok: 'Eliminar', peligro: true })) return;
    try { await db.remove('estudios', e.id); toast('Contenido eliminado'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); }
  });
}

export function formularioEstudio(e = null) {
  const nuevo = !e;
  formulario({
    titulo: nuevo ? 'Publicar contenido' : 'Editar contenido',
    campos: [
      { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: TIPOS_ESTUDIO },
      { nombre: 'titulo', etiqueta: 'Título', requerido: true },
      { nombre: 'referencia', etiqueta: 'Cita bíblica', ph: 'Ej.: Apocalipsis 8:1-6' },
      { nombre: 'contenido', etiqueta: 'Contenido', tipo: 'textarea', requerido: true, filas: 10 },
      { nombre: 'enlace', etiqueta: 'Enlace a material (PDF, video, Drive…)', tipo: 'url', ph: 'https://' },
      { nombre: 'etiquetas', etiqueta: 'Palabras clave para el buscador', ph: 'fe, oración, profecía' }
    ],
    valores: e || { tipo: 'estudio' },
    boton: nuevo ? 'Publicar' : 'Guardar',
    alEnviar: async (d) => {
      if (d.enlace && !/^https?:\/\//i.test(d.enlace)) throw new Error('El enlace debe empezar con http:// o https://');
      try {
        if (nuevo) { await db.add('estudios', { ...d, autorId: uid(), autorNombre: miNombre(), creado: Date.now(), actualizado: Date.now() }); toast('Contenido publicado'); }
        else { await db.update('estudios', e.id, { ...d, actualizado: Date.now() }); toast('Contenido actualizado'); }
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}
