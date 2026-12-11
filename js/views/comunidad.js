// Predicaciones, encuestas, ofrendas, ayuda práctica y espacio de cada ministerio
import { db, mensajeError } from '../data.js';
import { datos, sesion, uid, puede, esAdmin, esLider, miNombre, nombreCompleto, alCambiar } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, relativo, fmtFecha, hoyISO, vacio, abrirExterno, compartirTexto, avatar } from '../ui.js';
import { itemActividad, conectarActividades } from './comun.js';

const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const idYoutube = (url) => { const m = String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|live\/|embed\/)([\w-]{11})/); return m ? m[1] : null; };
async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { } x.remove(); return ok;
  }
}

// ======================= Predicaciones =======================
export function vistaPredicaciones(ctx) {
  const edita = puede('estudios');
  let lista = null; let q = '';
  if (edita) ctx.fab('mas', 'Agregar predicación', () => formularioPredicacion());
  ctx.el.innerHTML = `<div class="buscador">${icono('buscar')}<input class="entrada" id="q" type="search" placeholder="Buscar por título, predicador, cita o serie…"></div><div id="l"></div>`;
  $('#q', ctx.el).oninput = (e) => { q = e.target.value; pintar(); };
  function pintar() {
    const c = $('#l', ctx.el);
    if (!lista) { c.innerHTML = '<div class="cargando"></div>'; return; }
    const t = sinTildes(q).trim();
    const l = lista.filter(p => !t || t.split(/\s+/).every(w => sinTildes(`${p.titulo} ${p.predicador} ${p.cita} ${p.serie} ${p.resumen}`).includes(w)));
    c.innerHTML = l.length ? l.map(p => {
      const yt = idYoutube(p.enlace);
      return `<div class="tarjeta pulsable" data-p="${esc(p.id)}" style="padding:0;overflow:hidden">
        ${yt ? `<div style="aspect-ratio:16/9;background:#000 url(https://i.ytimg.com/vi/${yt}/hqdefault.jpg) center/cover;position:relative"><span style="position:absolute;inset:0;display:grid;place-items:center"><span style="width:58px;height:58px;border-radius:50%;background:rgba(8,18,42,.75);display:grid;place-items:center;color:#fff">▶</span></span></div>` : ''}
        <div style="padding:14px 16px"><b style="font-family:var(--serif);font-size:1.15rem">${esc(p.titulo)}</b>
          <div class="texto-2" style="font-size:.86rem">${esc(p.predicador || '')}${p.fecha ? ', ' + esc(fmtFecha(p.fecha, { corto: true })) : ''}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${p.cita ? `<span class="insignia oro">${esc(p.cita)}</span>` : ''}${p.serie ? `<span class="insignia">${esc(p.serie)}</span>` : ''}</div></div></div>`;
    }).join('') : `<div class="tarjeta">${vacio(t ? 'No se encontraron predicaciones.' : 'Todavía no hay predicaciones cargadas.', 'iglesia')}</div>`;
    $$('[data-p]', c).forEach(x => x.onclick = () => fichaPredicacion(lista.find(p => p.id === x.dataset.p)));
  }
  function fichaPredicacion(p) {
    if (!p) return;
    const m = modal({
      titulo: 'Predicación',
      cuerpo: `<h2>${esc(p.titulo)}</h2><p class="texto-2">${esc(p.predicador || '')}${p.fecha ? ', ' + esc(fmtFecha(p.fecha)) : ''}</p>
        ${p.cita ? `<p><span class="insignia oro">${esc(p.cita)}</span></p>` : ''}
        ${p.resumen ? `<div class="tarjeta"><p class="pre" style="margin:0;font-family:var(--serif);font-size:1.05rem;line-height:1.6">${esc(p.resumen)}</p></div>` : ''}
        ${p.enlace ? `<button class="btn oro bloque" data-x="ver">${icono('enlace')} ${idYoutube(p.enlace) ? 'Ver en YouTube' : 'Abrir enlace'}</button>` : ''}
        <div class="acciones"><button class="btn sec chico" data-x="compartir">${icono('compartir')} Compartir</button>
        ${edita ? `<button class="btn sec chico" data-x="editar">${icono('editar')} Editar</button><button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar</button>` : ''}</div>`
    });
    const b = (k, f) => { const x = $(`[data-x="${k}"]`, m.el); if (x) x.onclick = f; };
    b('ver', () => abrirExterno(p.enlace));
    b('compartir', () => compartirTexto(`📖 ${p.titulo}\n${p.predicador || ''}${p.cita ? ' — ' + p.cita : ''}${p.resumen ? '\n\n' + p.resumen : ''}${p.enlace ? '\n\n' + p.enlace : ''}\n\nLa Séptima Trompeta`));
    b('editar', () => { m.cerrar(); setTimeout(() => formularioPredicacion(p), 200); });
    b('borrar', async () => { if (!await confirmar('¿Eliminar esta predicación?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('predicaciones', p.id); toast('Eliminada'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); } });
  }
  function formularioPredicacion(p = null) {
    formulario({
      titulo: p ? 'Editar predicación' : 'Agregar predicación',
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', requerido: true },
        { nombre: 'predicador', etiqueta: 'Predicador', requerido: true },
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', fila: true },
        { nombre: 'cita', etiqueta: 'Cita bíblica', fila: true, ph: 'Ap 8:1-6' },
        { nombre: 'serie', etiqueta: 'Serie (opcional)', ph: 'Ej.: Las siete trompetas' },
        { nombre: 'enlace', etiqueta: 'Enlace del video o audio', tipo: 'url', ph: 'https://youtube.com/…' },
        { nombre: 'resumen', etiqueta: 'Resumen o puntos principales', tipo: 'textarea', filas: 6 }
      ],
      valores: p || { fecha: hoyISO() },
      alEnviar: async (d) => {
        if (d.enlace && !/^https?:\/\//i.test(d.enlace)) throw new Error('El enlace debe empezar con https://');
        try { if (p) await db.update('predicaciones', p.id, d); else await db.add('predicaciones', { ...d, autorId: uid(), creado: Date.now() }); toast('Predicación guardada'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    });
  }
  pintar();
  return db.watch('predicaciones', { orderBy: ['fecha', 'desc'], limit: 300 }, l => { lista = l; pintar(); }, () => { lista = []; pintar(); });
}

// ======================= Encuestas =======================
export function vistaEncuestas(ctx) {
  const crea = puede('avisos');
  let encuestas = null; let mios = [];
  if (crea) ctx.fab('mas', 'Nueva encuesta', () => formularioEncuesta());
  const offs = [
    db.watch('encuestas', { orderBy: ['creado', 'desc'], limit: 40 }, l => { encuestas = l; pintar(); }, () => { encuestas = []; pintar(); }),
    db.watch('votos', { where: [['uid', '==', uid()]] }, l => { mios = l; pintar(); })
  ];
  function pintar() {
    if (!encuestas) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const hoy = hoyISO();
    ctx.el.innerHTML = encuestas.length ? `<div class="grupo">${encuestas.map(e => {
      const voto = mios.find(v => v.encuestaId === e.id);
      const cerrada = e.cierre && e.cierre < hoy;
      return `<div class="item" data-e="${esc(e.id)}"><div class="acceso"><span class="ic">${icono('lista')}</span></div>
        <div class="cuerpo"><b>${esc(e.pregunta)}</b><div class="meta"><span>${esc(relativo(e.creado))}</span>
        ${cerrada ? '<span class="insignia">Cerrada</span>' : voto ? '<span class="insignia verde">Votaste</span>' : '<span class="insignia oro">Votá</span>'}</div></div></div>`;
    }).join('')}</div>` : `<div class="tarjeta">${vacio('No hay encuestas.' + (crea ? ' Tocá + para crear una.' : ''), 'lista')}</div>`;
    $$('[data-e]', ctx.el).forEach(x => x.onclick = () => detalleEncuesta(encuestas.find(e => e.id === x.dataset.e)));
  }
  function detalleEncuesta(e) {
    if (!e) return;
    let votos = [];
    const m = modal({ titulo: 'Encuesta', alCerrar: () => off() });
    const dib = () => {
      const mio = votos.find(v => v.uid === uid());
      const cerrada = e.cierre && e.cierre < hoyISO();
      const total = votos.length;
      const cuenta = (i) => votos.filter(v => v.opcion === i).length;
      m.el.innerHTML = `<h2>${esc(e.pregunta)}</h2>
        <p class="texto-2" style="font-size:.85rem">${total} voto${total === 1 ? '' : 's'}${e.cierre ? `, ${cerrada ? 'cerró' : 'cierra'} el ${esc(fmtFecha(e.cierre, { corto: true }))}` : ''}. Los resultados no muestran quién votó.</p>
        ${(e.opciones || []).map((o, i) => { const n = cuenta(i); const pct = total ? Math.round(n * 100 / total) : 0;
          return `<button class="tarjeta" data-o="${i}" ${cerrada ? 'disabled' : ''} style="display:block;width:100%;text-align:left;cursor:${cerrada ? 'default' : 'pointer'};padding:12px 14px;margin-bottom:8px;${mio?.opcion === i ? 'border-color:var(--oro);box-shadow:0 0 0 3px color-mix(in srgb,var(--oro) 18%,transparent)' : ''}">
            <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(o)}</b><span class="texto-2">${mio || cerrada ? pct + '%' : ''}</span></div>
            ${mio || cerrada ? `<div class="barra-cupo" style="margin:8px 0 0"><i style="width:${pct}%"></i></div>` : ''}</button>`; }).join('')}
        ${!mio && !cerrada ? '<p class="texto-2" style="font-size:.85rem">Tocá una opción para votar. Podés cambiar tu voto después.</p>' : ''}
        ${puede('avisos') ? `<div class="acciones"><button class="btn peligro chico" data-x="borrar">${icono('borrar')} Eliminar encuesta</button></div>` : ''}`;
      $$('[data-o]', m.el).forEach(b => b.onclick = async () => {
        if (cerrada) return;
        try { await db.set('votos', `${e.id}_${uid()}`, { encuestaId: e.id, uid: uid(), opcion: +b.dataset.o, creado: Date.now() }); toast('Voto registrado'); }
        catch (er) { toast(mensajeError(er), 'error'); }
      });
      const bb = $('[data-x="borrar"]', m.el);
      if (bb) bb.onclick = async () => { if (!await confirmar('¿Eliminar la encuesta?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('encuestas', e.id); toast('Encuesta eliminada'); m.cerrar(); } catch (er) { toast(mensajeError(er), 'error'); } };
    };
    const off = db.watch('votos', { where: [['encuestaId', '==', e.id]] }, l => { votos = l; dib(); });
    dib();
  }
  function formularioEncuesta() {
    formulario({
      titulo: 'Nueva encuesta',
      campos: [
        { nombre: 'pregunta', etiqueta: 'Pregunta', requerido: true, ph: 'Ej.: ¿Qué día hacemos la vigilia?' },
        { nombre: 'opciones', etiqueta: 'Opciones (una por renglón)', tipo: 'textarea', requerido: true, ph: 'Viernes\nSábado' },
        { nombre: 'cierre', etiqueta: 'Cierra el día (opcional)', tipo: 'date' }
      ],
      boton: 'Publicar encuesta',
      alEnviar: async (d) => {
        const opciones = d.opciones.split('\n').map(x => x.trim()).filter(Boolean);
        if (opciones.length < 2) throw new Error('Escribí al menos 2 opciones, una por renglón.');
        if (opciones.length > 10) throw new Error('Máximo 10 opciones.');
        try { await db.add('encuestas', { pregunta: d.pregunta, opciones, cierre: d.cierre, creadoPor: uid(), autorNombre: miNombre(), creado: Date.now() }); toast('Encuesta publicada'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    });
  }
  pintar();
  return () => offs.forEach(o => o());
}

// ======================= Ofrendas =======================
export function vistaOfrendas(ctx) {
  let o = undefined;
  const pintar = () => {
    if (o === undefined) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const filas = o ? [['Titular', o.titular], ['Banco o billetera', o.banco], ['Alias', o.alias], ['CBU / CVU', o.cbu]].filter(f => f[1]) : [];
    ctx.el.innerHTML = `
      <div class="versiculo"><p style="margin:0;font-family:var(--serif);font-size:1.1rem;font-style:italic">«Cada uno dé como propuso en su corazón: no con tristeza, ni por necesidad, porque Dios ama al dador alegre.»</p><div class="etiqueta" style="margin-top:6px">2 Corintios 9:7 (RVR1960)</div></div>
      ${filas.length ? `<div class="menu-lista">${filas.map(([k, v]) => `<button data-copiar="${esc(v)}"><span style="flex:1"><small class="texto-2" style="display:block;font-weight:500">${k}</small>${esc(v)}</span>${icono('copiar')}</button>`).join('')}</div>
        ${o.texto ? `<div class="tarjeta"><p class="pre" style="margin:0">${esc(o.texto)}</p></div>` : ''}
        ${o.enlace ? `<button class="btn oro bloque" data-x="enlace">${icono('enlace')} Abrir enlace de pago</button>` : ''}`
        : `<div class="tarjeta">${vacio('El administrador todavía no cargó los datos para ofrendar.', 'corazon')}</div>`}
      ${esAdmin() ? `<button class="btn sec bloque mt" data-x="editar">${icono('editar')} Editar datos</button>` : ''}`;
    $$('[data-copiar]', ctx.el).forEach(b => b.onclick = async () => toast(await copiarTexto(b.dataset.copiar) ? 'Copiado' : 'No se pudo copiar', 'ok'));
    const e = $('[data-x="enlace"]', ctx.el); if (e) e.onclick = () => abrirExterno(o.enlace);
    const ed = $('[data-x="editar"]', ctx.el);
    if (ed) ed.onclick = () => formulario({
      titulo: 'Datos para ofrendar',
      campos: [
        { nombre: 'titular', etiqueta: 'Titular de la cuenta' },
        { nombre: 'banco', etiqueta: 'Banco o billetera' },
        { nombre: 'alias', etiqueta: 'Alias' },
        { nombre: 'cbu', etiqueta: 'CBU / CVU' },
        { nombre: 'enlace', etiqueta: 'Enlace de pago (opcional)', tipo: 'url' },
        { nombre: 'texto', etiqueta: 'Mensaje para los hermanos', tipo: 'textarea', filas: 3 }
      ],
      valores: o || {},
      alEnviar: async (d) => { try { await db.set('config', 'ofrendas', { ...d, actualizado: Date.now() }); toast('Datos guardados'); } catch (er) { throw new Error(mensajeError(er)); } }
    });
  };
  pintar();
  return db.watchDoc('config', 'ofrendas', d => { o = d; pintar(); }, () => { o = null; pintar(); });
}

// ======================= Ayuda práctica =======================
export function vistaAyuda(ctx) {
  let tipo = 'necesito'; let lista = null;
  ctx.fab('mas', 'Publicar', () => formularioAyuda());
  function pintar() {
    if (!lista) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const l = lista.filter(a => a.tipo === tipo && !a.resuelto).concat(lista.filter(a => a.tipo === tipo && a.resuelto && a.autorId === uid()));
    ctx.el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">«Sobrellevad los unos las cargas de los otros» (Gálatas 6:2). Pedí o ofrecé ayuda práctica: mudanzas, trámites, ropa, comida, arreglos, cuidar niños.</p>
      <div class="pestanas"><button data-t="necesito" class="${tipo === 'necesito' ? 'activo' : ''}">Necesito</button><button data-t="ofrezco" class="${tipo === 'ofrezco' ? 'activo' : ''}">Ofrezco</button></div>
      ${l.length ? l.map(a => `<div class="tarjeta">
        <div class="pedido"><div class="autor">${avatar(datos.usuarios.find(u => u.id === a.autorId) || { nombre: a.autorNombre })}<div><b>${esc(a.autorNombre)}</b><small>${esc(relativo(a.creado))}</small></div>${a.resuelto ? '<span class="insignia verde" style="margin-left:auto">Resuelto</span>' : ''}</div></div>
        <h3>${esc(a.titulo)}</h3>${a.texto ? `<p class="pre">${esc(a.texto)}</p>` : ''}
        <div class="acciones">
          ${a.autorId !== uid() ? `<button class="btn chico oro" data-wa="${esc(a.id)}">${tipo === 'necesito' ? 'Puedo ayudar' : 'Me interesa'}</button>` : `${!a.resuelto ? `<button class="btn chico sec" data-res="${esc(a.id)}">${icono('check')} Marcar resuelto</button>` : ''}`}
          ${a.autorId === uid() || esAdmin() ? `<button class="btn-icono" data-del="${esc(a.id)}" aria-label="Eliminar">${icono('borrar')}</button>` : ''}
        </div></div>`).join('') : `<div class="tarjeta">${vacio(tipo === 'necesito' ? 'Nadie pidió ayuda por ahora.' : 'Nadie ofreció ayuda por ahora.', 'corazon')}</div>`}`;
    $$('[data-t]', ctx.el).forEach(b => b.onclick = () => { tipo = b.dataset.t; pintar(); });
    $$('[data-wa]', ctx.el).forEach(b => b.onclick = async () => {
      const a = lista.find(x => x.id === b.dataset.wa);
      const c = datos.contactos.find(x => x.id === a.autorId) || await db.get('contactos', a.autorId).catch(() => null);
      const tel = (a.telefono || c?.telefono || '').replace(/\D/g, '');
      const txt = `Hola ${a.autorNombre.split(' ')[0]}, vi en la app de la iglesia tu publicación «${a.titulo}». ${tipo === 'necesito' ? 'Te puedo ayudar.' : 'Me interesa.'} Bendiciones, ${miNombre()}`;
      abrirExterno((tel ? 'https://wa.me/' + tel : 'https://wa.me/') + '?text=' + encodeURIComponent(txt));
    });
    $$('[data-res]', ctx.el).forEach(b => b.onclick = async () => { try { await db.update('ayuda', b.dataset.res, { resuelto: true }); toast('¡Gloria a Dios!'); } catch (er) { toast(mensajeError(er), 'error'); } });
    $$('[data-del]', ctx.el).forEach(b => b.onclick = async () => { if (!await confirmar('¿Eliminar la publicación?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('ayuda', b.dataset.del); toast('Eliminada'); } catch (er) { toast(mensajeError(er), 'error'); } });
  }
  function formularioAyuda() {
    formulario({
      titulo: 'Publicar',
      campos: [
        { nombre: 'tipo', etiqueta: '¿Qué querés publicar?', tipo: 'select', opciones: [['necesito', 'Necesito ayuda'], ['ofrezco', 'Ofrezco ayuda']] },
        { nombre: 'titulo', etiqueta: 'Título', requerido: true, ph: 'Ej.: Necesito ayuda con una mudanza el sábado' },
        { nombre: 'texto', etiqueta: 'Detalles', tipo: 'textarea', filas: 4 },
        { nombre: 'telefono', etiqueta: 'WhatsApp para que te contacten (opcional)', tipo: 'tel' }
      ],
      valores: { tipo },
      boton: 'Publicar',
      alEnviar: async (d) => { try { await db.add('ayuda', { ...d, autorId: uid(), autorNombre: miNombre(), resuelto: false, creado: Date.now() }); tipo = d.tipo; toast('Publicado'); } catch (er) { throw new Error(mensajeError(er)); } }
    });
  }
  pintar();
  return db.watch('ayuda', { orderBy: ['creado', 'desc'], limit: 100 }, l => { lista = l; pintar(); }, () => { lista = []; pintar(); });
}

// ======================= Espacio de cada ministerio =======================
export function vistaMinisterio(ctx) {
  const id = ctx.params[0];
  const misIds = () => [sesion.perfil?.ministerio, sesion.perfil?.grupo].filter(Boolean);
  if (!id) {
    const pintarLista = () => {
      const ms = datos.ministerios.slice().sort((a, b) => (misIds().includes(b.id) - misIds().includes(a.id)) || a.nombre.localeCompare(b.nombre));
      ctx.el.innerHTML = `<p class="texto-2" style="font-size:.88rem">Cada ministerio y grupo tiene su espacio con integrantes, agenda y mensajes internos. Los mensajes sólo los ven sus integrantes y los líderes.</p>
        <div class="grupo">${ms.length ? ms.map(m => `<a class="item" href="#/ministerio/${esc(m.id)}" style="text-decoration:none;color:inherit"><div class="acceso"><span class="ic">${icono(m.tipo === 'grupo' ? 'grupo' : 'iglesia')}</span></div>
          <div class="cuerpo"><b>${esc(m.nombre)}</b><div class="meta"><span>${m.tipo === 'grupo' ? 'Grupo' : 'Ministerio'}</span><span>${datos.usuarios.filter(u => u.estado === 'activo' && (u.ministerio === m.id || u.grupo === m.id)).length} integrantes</span>${misIds().includes(m.id) ? '<span class="insignia verde">Mío</span>' : ''}</div></div></a>`).join('') : vacio('Todavía no hay ministerios. El administrador los crea en Administración.', 'grupo')}</div>`;
    };
    pintarLista();
    return alCambiar(['ministerios', 'usuarios'], pintarLista);
  }
  let mensajes = null; let offMsg = null;
  const soyParte = () => misIds().includes(id) || esLider();
  const pintar = () => {
    const m = datos.ministerios.find(x => x.id === id);
    if (!m) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    ctx.titulo(m.nombre);
    const integrantes = datos.usuarios.filter(u => u.estado === 'activo' && (u.ministerio === id || u.grupo === id)).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b)));
    const agenda = datos.eventos.filter(e => e.ministerioId === id && e.fecha >= hoyISO() && e.estado !== 'cancelado').map(e => ({ ...e, _tipo: 'evento' }));
    ctx.el.innerHTML = `
      <div class="tarjeta"><h2 style="margin-bottom:4px">${esc(m.nombre)}</h2>
        <p class="texto-2" style="margin:0">${m.tipo === 'grupo' ? 'Grupo' : 'Ministerio'}${m.liderNombre ? ', a cargo de ' + esc(m.liderNombre) : ''}</p>
        ${m.descripcion ? `<p class="pre mt" style="margin-bottom:0">${esc(m.descripcion)}</p>` : ''}</div>
      <div class="seccion-titulo"><h2>Agenda</h2></div>
      <div class="grupo" id="ag">${agenda.length ? agenda.map(itemActividad).join('') : vacio('No hay actividades próximas de este ministerio.', 'calendario')}</div>
      <div class="seccion-titulo"><h2>Mensajes</h2>${soyParte() ? '<button class="link" id="nuevo">+ Escribir</button>' : ''}</div>
      ${!soyParte() ? `<div class="tarjeta">${vacio('Los mensajes son sólo para los integrantes.', 'candado')}</div>` :
        !mensajes ? '<div class="cargando"></div>' : mensajes.length ? mensajes.map(x => `<div class="tarjeta">
          <div class="pedido"><div class="autor">${avatar(datos.usuarios.find(u => u.id === x.autorId) || { nombre: x.autorNombre })}<div><b>${esc(x.autorNombre)}</b><small>${esc(relativo(x.creado))}</small></div>
          ${x.autorId === uid() || esAdmin() ? `<button class="btn-icono" style="margin-left:auto" data-del="${esc(x.id)}" aria-label="Eliminar">${icono('borrar')}</button>` : ''}</div></div>
          <p class="pre" style="margin:0">${esc(x.texto)}</p></div>`).join('') : `<div class="tarjeta">${vacio('Todavía no hay mensajes. ¡Escribí el primero!', 'megafono')}</div>`}
      <div class="seccion-titulo"><h2>Integrantes</h2><span class="insignia oro">${integrantes.length}</span></div>
      <div class="tarjeta"><div class="personas">${integrantes.map(u => `<span class="persona">${avatar(u, 'chico')}${esc(nombreCompleto(u))}</span>`).join('') || '<span class="texto-2">Sin integrantes asignados.</span>'}</div></div>`;
    conectarActividades($('#ag', ctx.el));
    const n = $('#nuevo', ctx.el);
    if (n) n.onclick = () => formulario({
      titulo: 'Mensaje para ' + m.nombre,
      campos: [{ nombre: 'texto', etiqueta: 'Mensaje', tipo: 'textarea', requerido: true }],
      boton: 'Enviar',
      alEnviar: async (d) => { try { await db.add('mensajes', { ministerioId: id, texto: d.texto, autorId: uid(), autorNombre: miNombre(), creado: Date.now() }); toast('Mensaje enviado'); } catch (er) { throw new Error(mensajeError(er)); } }
    });
    $$('[data-del]', ctx.el).forEach(b => b.onclick = async () => { if (!await confirmar('¿Eliminar el mensaje?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('mensajes', b.dataset.del); } catch (er) { toast(mensajeError(er), 'error'); } });
  };
  if (soyParte()) offMsg = db.watch('mensajes', { where: [['ministerioId', '==', id]] }, l => { mensajes = l.sort((a, b) => b.creado - a.creado).slice(0, 80); pintar(); }, () => { mensajes = []; pintar(); });
  pintar();
  const off = alCambiar(['ministerios', 'usuarios', 'eventos'], pintar);
  return () => { off(); offMsg?.(); };
}
