// Servidores del culto y repertorio de alabanza
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, miNombre, nombreCompleto, usuarioPorId, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, fmtFecha, cajaFecha, hoyISO, vacio, abrirExterno, compartirTexto } from '../ui.js';
import { seccionesEvento, opcionesMiembros, detalleEvento } from './comun.js';

// ======================= Servidores del culto =======================
export const ROLES_SERVICIO = ['Dirección del culto', 'Predicación', 'Alabanza (voz)', 'Músicos', 'Lectura bíblica', 'Oración', 'Ofrenda', 'Recepción y ujieres', 'Sonido y proyección', 'Ministerio de niños', 'Limpieza', 'Otro'];
const ESTADOS = { pendiente: ['Sin confirmar', 'oro'], confirmado: ['Confirmado', 'verde'], cambio: ['Pidió cambio', 'rojo'] };
const serviciosDe = (eventoId) => datos.servicios.filter(s => s.eventoId === eventoId).sort((a, b) => ROLES_SERVICIO.indexOf(a.rol) - ROLES_SERVICIO.indexOf(b.rol));

seccionesEvento.push({
  claves: ['servicios'],
  html: (e) => {
    const ss = serviciosDe(e.id);
    if (!ss.length && !puede('eventos')) return '';
    return `<div class="tarjeta"><div class="tarjeta-titulo"><h3>Servidores</h3>${puede('eventos') ? '<button class="link" data-srv="asignar">+ Asignar</button>' : ''}</div>
      ${ss.length ? `<div class="grupo" style="margin:0;border:0">${ss.map(s => {
        const [t, c] = ESTADOS[s.estado] || ['', ''];
        const mio = s.uid === uid();
        return `<div class="item" style="cursor:default;padding:10px 0">
          <div class="cuerpo"><b>${esc(s.rol)}</b><div class="meta"><span>${esc(s.nombre)}</span><span class="insignia ${c}">${t}</span></div>${s.nota ? `<div class="texto-2" style="font-size:.84rem">${esc(s.nota)}</div>` : ''}</div>
          ${mio && s.estado !== 'confirmado' ? `<button class="btn chico oro" data-srv="confirmar" data-id="${esc(s.id)}">Confirmo</button>` : ''}
          ${mio ? `<button class="btn chico sec" data-srv="cambio" data-id="${esc(s.id)}">No puedo</button>` : ''}
          ${puede('eventos') ? `<button class="btn-icono" data-srv="quitar" data-id="${esc(s.id)}" aria-label="Quitar">${icono('x')}</button>` : ''}
        </div>`;
      }).join('')}</div>` : '<p class="texto-2" style="margin:0">Todavía no hay servidores asignados.</p>'}</div>`;
  },
  conectar: (r, e) => {
    $$('[data-srv]', r).forEach(b => b.onclick = () => accionServicio(b.dataset.srv, b.dataset.id, e));
  }
});

async function accionServicio(acc, id, e) {
  try {
    if (acc === 'asignar') {
      formulario({
        titulo: 'Asignar servidor',
        campos: [
          { nombre: 'rol', etiqueta: 'Servicio', tipo: 'select', opciones: ROLES_SERVICIO.map(r => [r, r]) },
          { nombre: 'persona', etiqueta: 'Hermano', tipo: 'select', opciones: opcionesMiembros('Elegí un hermano'), requerido: true },
          { nombre: 'nota', etiqueta: 'Indicaciones (opcional)', ph: 'Ej.: llegar 30 min antes' }
        ],
        boton: 'Asignar',
        alEnviar: async (d) => {
          const u = usuarioPorId(d.persona); if (!u) throw new Error('Elegí un hermano.');
          try {
            await db.add('servicios', { eventoId: e.id, eventoTitulo: e.titulo, fecha: e.fecha, hora: e.horaInicio, rol: d.rol, uid: u.id, nombre: nombreCompleto(u), nota: d.nota, estado: 'pendiente', asignadoPor: uid(), creado: Date.now() });
            toast(`${u.nombre} asignado a ${d.rol}`);
          } catch (er) { throw new Error(mensajeError(er)); }
        }
      });
    } else if (acc === 'confirmar') {
      await db.update('servicios', id, { estado: 'confirmado' }); toast('¡Gracias por servir!');
    } else if (acc === 'cambio') {
      formulario({
        titulo: 'Pedir un cambio',
        campos: [{ nombre: 'nota', etiqueta: 'Contá por qué no podés (lo ve el encargado)', tipo: 'textarea', filas: 3 }],
        boton: 'Avisar al encargado',
        alEnviar: async (d) => { try { await db.update('servicios', id, { estado: 'cambio', nota: d.nota }); toast('Avisaste que no podés'); } catch (er) { throw new Error(mensajeError(er)); } }
      });
    } else if (acc === 'quitar') {
      if (!await confirmar('¿Quitar a este servidor?', { ok: 'Quitar', peligro: true })) return;
      await db.remove('servicios', id); toast('Servidor quitado');
    }
  } catch (er) { toast(mensajeError(er), 'error'); }
}

export function vistaServicios(ctx) {
  const dibujar = () => {
    const hoy = hoyISO();
    const mios = datos.servicios.filter(s => s.uid === uid() && s.fecha >= hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    const cambios = puede('eventos') ? datos.servicios.filter(s => s.estado === 'cambio' && s.fecha >= hoy) : [];
    const proximos = datos.servicios.filter(s => s.fecha >= hoy).sort((a, b) => (a.fecha + a.hora + a.rol).localeCompare(b.fecha + b.hora + b.rol));
    const porEvento = {}; proximos.forEach(s => (porEvento[s.eventoId] ||= []).push(s));
    ctx.el.innerHTML = `
      <h2>Mis servicios</h2>
      <div class="grupo">${!listo('servicios') ? '<div class="cargando"></div>' : mios.length ? mios.map(s => {
        const [t, c] = ESTADOS[s.estado] || ['', ''];
        return `<div class="item" data-ev="${esc(s.eventoId)}">${cajaFecha(s.fecha)}<div class="cuerpo"><b>${esc(s.rol)}</b><div class="meta"><span>${esc(s.eventoTitulo)}</span><span>${esc(s.hora)} h</span><span class="insignia ${c}">${t}</span></div></div></div>`;
      }).join('') : vacio('No tenés servicios asignados.', 'iglesia')}</div>
      ${cambios.length ? `<h2 class="mt">Pidieron cambio</h2><div class="grupo">${cambios.map(s => `<div class="item" data-ev="${esc(s.eventoId)}">${cajaFecha(s.fecha)}<div class="cuerpo"><b>${esc(s.rol)}: ${esc(s.nombre)}</b><div class="meta"><span>${esc(s.eventoTitulo)}</span></div>${s.nota ? `<div class="texto-2" style="font-size:.85rem">${esc(s.nota)}</div>` : ''}</div></div>`).join('')}</div>` : ''}
      <h2 class="mt">Cronograma de servidores</h2>
      ${Object.keys(porEvento).length ? Object.values(porEvento).map(ss => `<div class="tarjeta pulsable" data-ev="${esc(ss[0].eventoId)}">
        <div class="tarjeta-titulo"><h3 style="margin:0">${esc(ss[0].eventoTitulo)}</h3><span class="insignia">${esc(fmtFecha(ss[0].fecha, { corto: true }))}</span></div>
        ${ss.map(s => `<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0"><span class="texto-2">${esc(s.rol)}</span><span><b>${esc(s.nombre)}</b> ${s.estado === 'confirmado' ? '✓' : s.estado === 'cambio' ? '⚠' : ''}</span></div>`).join('')}
      </div>`).join('') : `<div class="tarjeta">${vacio('No hay servidores asignados en las próximas actividades.' + (puede('eventos') ? ' Se asignan desde cada actividad.' : ''), 'personas')}</div>`}
      ${puede('eventos') ? '<button class="btn sec bloque" id="copiar">' + icono('compartir') + ' Compartir cronograma</button>' : ''}`;
    $$('[data-ev]', ctx.el).forEach(x => x.onclick = () => detalleEvento(x.dataset.ev));
    const c = $('#copiar', ctx.el);
    if (c) c.onclick = () => compartirTexto('SERVIDORES — La Séptima Trompeta\n\n' + Object.values(porEvento).map(ss => `${ss[0].eventoTitulo} (${fmtFecha(ss[0].fecha, { corto: true })}, ${ss[0].hora} h)\n` + ss.map(s => `• ${s.rol}: ${s.nombre}`).join('\n')).join('\n\n'));
  };
  dibujar();
  return alCambiar(['servicios'], dibujar);
}

// ======================= Repertorio de alabanza =======================
const TONOS = ['', 'Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si', 'Dom', 'Do#m', 'Rem', 'Mibm', 'Mim', 'Fam', 'Fa#m', 'Solm', 'Sol#m', 'Lam', 'Sibm', 'Sim'];
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function vistaAlabanza(ctx) {
  const edita = puede('alabanza');
  let pestana = 'listas'; let canciones = null; let listas = null; let q = '';
  const offs = [
    db.watch('canciones', { orderBy: ['titulo', 'asc'], limit: 500 }, l => { canciones = l; dibujar(); }, () => { canciones = []; dibujar(); }),
    db.watch('listas', { where: [['fecha', '>=', hoyISO().slice(0, 4) + '-01-01']], orderBy: ['fecha', 'desc'], limit: 60 }, l => { listas = l; dibujar(); }, () => { listas = []; dibujar(); })
  ];
  if (edita) ctx.fab('mas', 'Agregar', () => pestana === 'listas' ? formularioLista() : formularioCancion());
  function dibujar() {
    const foco = document.activeElement?.id === 'qa';
    ctx.el.innerHTML = `
      <div class="pestanas"><button data-p="listas" class="${pestana === 'listas' ? 'activo' : ''}">Listas del culto</button><button data-p="canciones" class="${pestana === 'canciones' ? 'activo' : ''}">Canciones</button></div>
      ${pestana === 'canciones' ? `<div class="buscador">${icono('buscar')}<input class="entrada" id="qa" type="search" placeholder="Buscar canción o autor…" value="${esc(q)}"></div>` : ''}
      <div id="cont"></div>
      <p class="texto-2" style="font-size:.78rem;text-align:center;margin-top:16px">Las letras y acordes no se copian en la app por derechos de autor: cada canción tiene su enlace.</p>`;
    $$('[data-p]', ctx.el).forEach(b => b.onclick = () => { pestana = b.dataset.p; dibujar(); });
    const qa = $('#qa', ctx.el);
    if (qa) { qa.oninput = () => { q = qa.value; lista(); }; if (foco) { qa.focus(); qa.setSelectionRange(q.length, q.length); } }
    lista();
  }
  function lista() {
    const cont = $('#cont', ctx.el); if (!cont) return;
    if (pestana === 'canciones') {
      if (!canciones) { cont.innerHTML = '<div class="cargando"></div>'; return; }
      const t = sinTildes(q);
      const l = canciones.filter(c => !t || sinTildes(`${c.titulo} ${c.autor} ${c.etiquetas}`).includes(t));
      cont.innerHTML = `<div class="grupo">${l.length ? l.map(c => `<div class="item" data-c="${esc(c.id)}"><div class="acceso"><span class="ic" style="font-family:var(--serif);font-weight:700;font-size:.9rem">${esc(c.tono || '♪')}</span></div>
        <div class="cuerpo"><b>${esc(c.titulo)}</b><div class="meta"><span>${esc(c.autor || '')}</span>${c.etiquetas ? `<span>${esc(c.etiquetas)}</span>` : ''}</div></div></div>`).join('') : vacio('No hay canciones cargadas.', 'libro')}</div>`;
      $$('[data-c]', cont).forEach(x => x.onclick = () => fichaCancion(canciones.find(c => c.id === x.dataset.c)));
    } else {
      if (!listas) { cont.innerHTML = '<div class="cargando"></div>'; return; }
      const hoy = hoyISO();
      const l = listas.slice().sort((a, b) => (a.fecha >= hoy) === (b.fecha >= hoy) ? (a.fecha >= hoy ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha)) : (a.fecha >= hoy ? -1 : 1));
      cont.innerHTML = l.length ? l.map(li => `<div class="tarjeta pulsable" data-l="${esc(li.id)}">
        <div class="tarjeta-titulo"><h3 style="margin:0">${esc(li.titulo)}</h3><span class="insignia ${li.fecha >= hoy ? 'oro' : ''}">${esc(fmtFecha(li.fecha, { corto: true }))}</span></div>
        <ol style="margin:0;padding-left:20px">${(li.items || []).map(it => `<li>${esc(it.titulo)} <span class="texto-2">${esc(it.tono || '')}</span></li>`).join('')}</ol></div>`).join('')
        : `<div class="tarjeta">${vacio('No hay listas armadas.' + (edita ? ' Tocá + para armar la del próximo culto.' : ''), 'lista')}</div>`;
      $$('[data-l]', cont).forEach(x => x.onclick = () => fichaLista(listas.find(li => li.id === x.dataset.l), canciones || []));
    }
  }
  function formularioCancion(c = null) {
    formulario({
      titulo: c ? 'Editar canción' : 'Agregar canción',
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', requerido: true },
        { nombre: 'autor', etiqueta: 'Autor o intérprete' },
        { nombre: 'tono', etiqueta: 'Tono', tipo: 'select', opciones: TONOS.map(t => [t, t || '—']), fila: true },
        { nombre: 'tempo', etiqueta: 'Ritmo', tipo: 'select', opciones: [['', '—'], ['lenta', 'Lenta'], ['media', 'Media'], ['rapida', 'Rápida']], fila: true },
        { nombre: 'enlace', etiqueta: 'Enlace (YouTube, letra o acordes)', tipo: 'url', ph: 'https://' },
        { nombre: 'etiquetas', etiqueta: 'Temas', ph: 'adoración, santa cena, fuego…' }
      ],
      valores: c || {},
      alEnviar: async (d) => {
        if (d.enlace && !/^https?:\/\//i.test(d.enlace)) throw new Error('El enlace debe empezar con https://');
        try { if (c) await db.update('canciones', c.id, d); else await db.add('canciones', { ...d, creado: Date.now(), autorId: uid() }); toast('Canción guardada'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    });
  }
  function fichaCancion(c) {
    if (!c) return;
    const m = modal({
      titulo: c.titulo,
      cuerpo: `<p class="texto-2">${esc(c.autor || '')}</p><p>${c.tono ? `<span class="insignia oro">Tono: ${esc(c.tono)}</span>` : ''} ${c.tempo ? `<span class="insignia">${esc(c.tempo)}</span>` : ''}</p>
        ${c.enlace ? `<button class="btn sec bloque" data-x="abrir">${icono('enlace')} Abrir enlace</button>` : ''}
        ${edita ? `<div class="acciones"><button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button><button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button></div>` : ''}`
    });
    const b = (k, f) => { const x = $(`[data-x="${k}"]`, m.el); if (x) x.onclick = f; };
    b('abrir', () => abrirExterno(c.enlace));
    b('editar', () => { m.cerrar(); setTimeout(() => formularioCancion(c), 200); });
    b('borrar', async () => { if (!await confirmar('¿Eliminar la canción?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('canciones', c.id); toast('Eliminada'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); } });
  }
  function formularioLista(li = null) {
    const evs = datos.eventos.filter(e => e.fecha >= hoyISO() && e.estado !== 'cancelado').sort((a, b) => a.fecha.localeCompare(b.fecha));
    const cs = canciones || [];
    const elegidas = (li?.items || []).map(i => i.cancionId);
    formulario({
      titulo: li ? 'Editar lista' : 'Armar lista del culto',
      campos: [
        { nombre: 'eventoId', etiqueta: 'Actividad', tipo: 'select', opciones: [['', 'Sin actividad (elegí la fecha)'], ...evs.map(e => [e.id, `${fmtFecha(e.fecha, { corto: true })} — ${e.titulo}`])] },
        { nombre: 'titulo', etiqueta: 'Título', ph: 'Ej.: Culto del domingo' },
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date' },
        { nombre: 'notas', etiqueta: 'Notas para los músicos', tipo: 'textarea', filas: 3 }
      ],
      valores: li || { fecha: hoyISO() },
      boton: 'Guardar lista',
      extraHtml: `<div class="campo"><label>Canciones (en orden: tocá para agregar)</label>
        <ol id="orden" style="padding-left:20px;margin:0 0 10px"></ol>
        <div class="chips" style="flex-wrap:wrap;margin:0;padding:0">${cs.map(c => `<button type="button" class="chip" data-add="${esc(c.id)}">${esc(c.titulo)}${c.tono ? ' · ' + esc(c.tono) : ''}</button>`).join('') || '<span class="texto-2">Primero cargá canciones en la pestaña Canciones.</span>'}</div></div>`,
      alMontar: (form) => {
        const orden = [...elegidas];
        const pintar = () => {
          $('#orden', form).innerHTML = orden.map((id, i) => { const c = cs.find(x => x.id === id); return c ? `<li style="padding:3px 0">${esc(c.titulo)} <button type="button" class="link" data-q="${i}">quitar</button></li>` : ''; }).join('');
          $$('[data-q]', form).forEach(b => b.onclick = () => { orden.splice(+b.dataset.q, 1); pintar(); });
        };
        $$('[data-add]', form).forEach(b => b.onclick = () => { orden.push(b.dataset.add); pintar(); });
        form._orden = orden; pintar();
      },
      alEnviar: async (d, form) => {
        const ev = evs.find(e => e.id === d.eventoId) || datos.eventos.find(e => e.id === d.eventoId);
        const fecha = ev ? ev.fecha : d.fecha;
        if (!fecha) throw new Error('Elegí una actividad o una fecha.');
        const items = form._orden.map(id => cs.find(c => c.id === id)).filter(Boolean).map(c => ({ cancionId: c.id, titulo: c.titulo, tono: c.tono || '' }));
        if (!items.length) throw new Error('Agregá al menos una canción.');
        const data = { eventoId: d.eventoId, titulo: d.titulo || (ev ? ev.titulo : 'Alabanza'), fecha, notas: d.notas, items, actualizado: Date.now() };
        try { if (li) await db.update('listas', li.id, data); else await db.add('listas', { ...data, autorId: uid(), autorNombre: miNombre(), creado: Date.now() }); toast('Lista guardada'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    });
  }
  function fichaLista(li, cs) {
    if (!li) return;
    const m = modal({
      titulo: li.titulo,
      cuerpo: `<p class="texto-2">${esc(fmtFecha(li.fecha))}${li.autorNombre ? ' · armó ' + esc(li.autorNombre) : ''}</p>
        <div class="grupo">${(li.items || []).map((it, i) => { const c = cs.find(x => x.id === it.cancionId); return `<div class="item" ${c?.enlace ? `data-link="${esc(c.enlace)}"` : 'style="cursor:default"'}>
          <div class="acceso"><span class="ic" style="font-family:var(--serif);font-weight:700">${i + 1}</span></div><div class="cuerpo"><b>${esc(it.titulo)}</b><div class="meta">${it.tono ? `<span>Tono ${esc(it.tono)}</span>` : ''}${c?.autor ? `<span>${esc(c.autor)}</span>` : ''}${c?.enlace ? '<span>Abrir enlace</span>' : ''}</div></div></div>`; }).join('')}</div>
        ${li.notas ? `<div class="versiculo"><p class="pre" style="margin:0">${esc(li.notas)}</p></div>` : ''}
        <div class="acciones"><button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
        ${edita ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button><button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}</div>`
    });
    $$('[data-link]', m.el).forEach(x => x.onclick = () => abrirExterno(x.dataset.link));
    const b = (k, f) => { const x = $(`[data-x="${k}"]`, m.el); if (x) x.onclick = f; };
    b('compartir', () => compartirTexto(`🎵 ${li.titulo} — ${fmtFecha(li.fecha)}\n\n` + (li.items || []).map((it, i) => `${i + 1}. ${it.titulo}${it.tono ? ' (' + it.tono + ')' : ''}`).join('\n') + (li.notas ? '\n\n' + li.notas : '')));
    b('editar', () => { m.cerrar(); setTimeout(() => formularioLista(li), 200); });
    b('borrar', async () => { if (!await confirmar('¿Eliminar esta lista?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('listas', li.id); toast('Lista eliminada'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); } });
  }
  dibujar();
  return () => offs.forEach(o => o());
}
