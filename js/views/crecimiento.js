// Crecimiento espiritual: lectura bíblica anual, memorizar, diario, devocional y cadena de oración
import { db, mensajeError } from '../data.js';
import { datos, uid, puede, miNombre, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, relativo, fmtFecha, hoyISO, sumarDias, parseISO, isoDe, DIAS, vacio, abrirExterno, compartirTexto } from '../ui.js';
import { VERSICULOS, AVISO_RVR } from '../versiculos.js';

// ======================= Plan de lectura: la Biblia en un año =======================
const LIBROS = [
  ['GEN', 'Génesis', 50], ['EXO', 'Éxodo', 40], ['LEV', 'Levítico', 27], ['NUM', 'Números', 36], ['DEU', 'Deuteronomio', 34], ['JOS', 'Josué', 24], ['JDG', 'Jueces', 21], ['RUT', 'Rut', 4],
  ['1SA', '1 Samuel', 31], ['2SA', '2 Samuel', 24], ['1KI', '1 Reyes', 22], ['2KI', '2 Reyes', 25], ['1CH', '1 Crónicas', 29], ['2CH', '2 Crónicas', 36], ['EZR', 'Esdras', 10], ['NEH', 'Nehemías', 13],
  ['EST', 'Ester', 10], ['JOB', 'Job', 42], ['PSA', 'Salmos', 150], ['PRO', 'Proverbios', 31], ['ECC', 'Eclesiastés', 12], ['SNG', 'Cantares', 8], ['ISA', 'Isaías', 66], ['JER', 'Jeremías', 52],
  ['LAM', 'Lamentaciones', 5], ['EZK', 'Ezequiel', 48], ['DAN', 'Daniel', 12], ['HOS', 'Oseas', 14], ['JOL', 'Joel', 3], ['AMO', 'Amós', 9], ['OBA', 'Abdías', 1], ['JON', 'Jonás', 4],
  ['MIC', 'Miqueas', 7], ['NAM', 'Nahúm', 3], ['HAB', 'Habacuc', 3], ['ZEP', 'Sofonías', 3], ['HAG', 'Hageo', 2], ['ZEC', 'Zacarías', 14], ['MAL', 'Malaquías', 4],
  ['MAT', 'Mateo', 28], ['MRK', 'Marcos', 16], ['LUK', 'Lucas', 24], ['JHN', 'Juan', 21], ['ACT', 'Hechos', 28], ['ROM', 'Romanos', 16], ['1CO', '1 Corintios', 16], ['2CO', '2 Corintios', 13],
  ['GAL', 'Gálatas', 6], ['EPH', 'Efesios', 6], ['PHP', 'Filipenses', 4], ['COL', 'Colosenses', 4], ['1TH', '1 Tesalonicenses', 5], ['2TH', '2 Tesalonicenses', 3], ['1TI', '1 Timoteo', 6],
  ['2TI', '2 Timoteo', 4], ['TIT', 'Tito', 3], ['PHM', 'Filemón', 1], ['HEB', 'Hebreos', 13], ['JAS', 'Santiago', 5], ['1PE', '1 Pedro', 5], ['2PE', '2 Pedro', 3], ['1JN', '1 Juan', 5],
  ['2JN', '2 Juan', 1], ['3JN', '3 Juan', 1], ['JUD', 'Judas', 1], ['REV', 'Apocalipsis', 22]
];
const CAPITULOS = LIBROS.flatMap(([cod, nombre, n]) => Array.from({ length: n }, (_, i) => ({ cod, nombre, cap: i + 1 })));
const DIAS_PLAN = 365;

export function lecturaDelDia(n) { // n: 1..365
  const a = Math.floor((n - 1) * CAPITULOS.length / DIAS_PLAN), b = Math.floor(n * CAPITULOS.length / DIAS_PLAN);
  const caps = CAPITULOS.slice(a, b);
  const tramos = [];
  for (const c of caps) {
    const u = tramos[tramos.length - 1];
    if (u && u.cod === c.cod) u.hasta = c.cap; else tramos.push({ cod: c.cod, nombre: c.nombre, desde: c.cap, hasta: c.cap });
  }
  return tramos.map(t => ({ ...t, texto: `${t.nombre} ${t.desde}${t.hasta !== t.desde ? '–' + t.hasta : ''}`, enlace: `https://www.bible.com/es/bible/149/${t.cod}.${t.desde}.RVR1960` }));
}
export function diaDelPlan(iso = hoyISO()) {
  const d = parseISO(iso); const ini = new Date(d.getFullYear(), 0, 1);
  return Math.min(DIAS_PLAN, Math.floor((d - ini) / 86400000) + 1);
}
const isoDeDia = (n, anio) => isoDe(new Date(anio, 0, n));

export function vistaLectura(ctx) {
  const anio = new Date().getFullYear();
  let prog = undefined;
  const pintar = () => {
    if (prog === undefined) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const hechos = new Set(prog?.anio === anio ? prog.hechos || [] : []);
    const hoy = diaDelPlan();
    let racha = 0; for (let d = hechos.has(hoy) ? hoy : hoy - 1; d >= 1 && hechos.has(d); d--) racha++;
    const actual = prog?.anio === anio ? prog : null;
    const inicio = actual ? (actual.inicio || Math.min(...(actual.hechos || [hoy]), hoy)) : hoy;
    const atrasados = Array.from({ length: Math.max(0, hoy - inicio) }, (_, i) => inicio + i).filter(d => !hechos.has(d));
    const pct = Math.round(hechos.size * 100 / DIAS_PLAN);
    const tarjetaDia = (n, destacado) => {
      const lec = lecturaDelDia(n); const ok = hechos.has(n);
      return `<div class="tarjeta" style="${destacado ? 'border-color:var(--oro)' : ''}">
        <div class="tarjeta-titulo"><span class="insignia ${destacado ? 'oro' : ''}">Día ${n}, ${esc(fmtFecha(isoDeDia(n, anio), { corto: true }))}</span>${ok ? '<span class="insignia verde">Leído ✓</span>' : ''}</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">${lec.map(t => `<button class="btn sec" style="justify-content:space-between" data-leer="${esc(t.enlace)}"><span style="font-family:var(--serif);font-size:1.1rem">${esc(t.texto)}</span>${icono('enlace')}</button>`).join('')}</div>
        <button class="btn ${ok ? 'sec' : 'oro'} bloque" data-dia="${n}">${ok ? 'Desmarcar' : icono('check') + ' Ya lo leí'}</button></div>`;
    };
    ctx.el.innerHTML = `
      <div class="estadisticas">
        <div class="estadistica"><b>${hechos.size}<small style="font-size:.9rem;color:var(--texto-2)"> / ${DIAS_PLAN}</small></b><span>días leídos (${pct}%)</span></div>
        <div class="estadistica"><b>${racha}</b><span>${racha === 1 ? 'día seguido' : 'días seguidos'}</span></div>
      </div>
      <div class="barra-cupo" style="height:8px;margin:0 0 18px"><i style="width:${pct}%"></i></div>
      <h2>Lectura de hoy</h2>
      ${tarjetaDia(hoy, true)}
      ${atrasados.length ? `<div class="seccion-titulo"><h2>Para ponerte al día</h2><span class="insignia">${atrasados.length}</span></div>
        ${atrasados.length > 3 ? `<p class="texto-2" style="font-size:.88rem">Tenés ${atrasados.length} días sin marcar. No te desanimes: seguí con la lectura de hoy y recuperá de a poco.</p>` : ''}
        ${atrasados.slice(-3).reverse().map(n => tarjetaDia(n, false)).join('')}` : ''}
      ${!actual && hoy > 1 ? '<p class="texto-2" style="font-size:.85rem">Empezás hoy, junto con la iglesia. Los días anteriores no cuentan como atrasados: podés leerlos cuando quieras.</p>' : ''}
      <p class="texto-2" style="font-size:.8rem;text-align:center">Toda la iglesia lee el mismo pasaje cada día (Génesis a Apocalipsis en un año). Los enlaces abren la Reina-Valera 1960 en bible.com.</p>`;
    $$('[data-leer]', ctx.el).forEach(b => b.onclick = () => abrirExterno(b.dataset.leer));
    $$('[data-dia]', ctx.el).forEach(b => b.onclick = async () => {
      const n = +b.dataset.dia; const ya = hechos.has(n);
      try {
        if (!prog || prog.anio !== anio) await db.set('lecturas', uid(), { uid: uid(), anio, inicio: hoy, hechos: ya ? [] : [n], actualizado: Date.now() });
        else await db.update('lecturas', uid(), { hechos: ya ? db.quitar(n) : db.union(n), actualizado: Date.now() });
        if (!ya) toast(n === hoy ? '¡Bien! Lectura de hoy cumplida.' : 'Día marcado');
      } catch (er) { toast(mensajeError(er), 'error'); }
    });
  };
  pintar();
  return db.watchDoc('lecturas', uid(), d => { prog = d; pintar(); }, () => { prog = null; pintar(); });
}

// ======================= Memorizar versículos =======================
const lunesDe = (iso) => sumarDias(iso, -((parseISO(iso).getDay() + 6) % 7));

export function vistaMemoria(ctx) {
  const edita = puede('estudios');
  let programados = null; let nivel = 0; let revelar = new Set();
  if (edita) ctx.fab('mas', 'Programar versículo', () => formulario({
    titulo: 'Versículo para memorizar',
    campos: [
      { nombre: 'semana', etiqueta: 'Semana que empieza el lunes', tipo: 'date', requerido: true },
      { nombre: 'cita', etiqueta: 'Cita', requerido: true },
      { nombre: 'texto', etiqueta: 'Texto', tipo: 'textarea', requerido: true }
    ],
    valores: { semana: lunesDe(sumarDias(hoyISO(), 7)) },
    alEnviar: async (d) => { const s = lunesDe(d.semana); try { await db.set('memoria', s, { semana: s, cita: d.cita, texto: d.texto, autorId: uid(), creado: Date.now() }); toast('Versículo programado'); } catch (er) { throw new Error(mensajeError(er)); } }
  }));
  const actual = () => {
    const s = lunesDe(hoyISO());
    const p = (programados || []).find(x => x.semana === s);
    if (p) return p;
    const n = Math.floor(parseISO(s).getTime() / (7 * 86400000));
    const [cita, texto] = VERSICULOS[(n * 7 + 3) % VERSICULOS.length];
    return { semana: s, cita, texto, incluido: true };
  };
  const clave = (v) => 'st_memoria_' + v.semana;
  const pintar = () => {
    if (!programados) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const v = actual();
    const palabras = v.texto.split(/\s+/);
    const oculta = (i) => {
      if (revelar.has(i)) return false;
      if (nivel === 0) return false;
      if (nivel === 1) return i % 3 === 1;
      if (nivel === 2) return i % 2 === 0 || i % 3 === 1;
      return true;
    };
    const lo = localStorage.getItem(clave(v)) === '1';
    ctx.el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">Un versículo por semana para guardar en el corazón (Salmo 119:11). Practicá ocultando palabras y tocá una palabra oculta para verla.</p>
      <div class="cielo" style="margin:0 0 16px;border-radius:var(--r-lg);padding:28px 22px">
        <p class="saludo" style="margin-bottom:12px">Semana del ${esc(fmtFecha(v.semana, { corto: true }))}</p>
        <p style="font-family:var(--serif);font-size:1.35rem;line-height:1.7;margin:0;color:#F6F1E2">${palabras.map((w, i) => oculta(i)
          ? `<button data-w="${i}" style="border:0;border-bottom:2px solid var(--oro);background:rgba(255,255,255,.06);color:transparent;font:inherit;border-radius:4px;padding:0 2px;cursor:pointer">${esc(w.replace(/[^,.;:¿?¡!»«]/g, '_'))}</button>`
          : esc(w)).join(' ')}</p>
        <p style="color:var(--oro-claro);font-weight:600;margin:14px 0 0">${esc(v.cita)}</p>
        ${v.incluido ? `<small class="derechos">${esc(AVISO_RVR)}</small>` : ''}
      </div>
      <div class="pestanas">${['Leer', 'Fácil', 'Medio', 'Todo oculto'].map((t, i) => `<button data-n="${i}" class="${nivel === i ? 'activo' : ''}">${t}</button>`).join('')}</div>
      <button class="btn ${lo ? 'sec' : 'oro'} bloque" id="lo">${lo ? 'Lo marqué como memorizado ✓' : icono('check') + ' ¡Lo memoricé!'}</button>
      <button class="btn sec bloque mt" id="comp">${icono('compartir')} Compartir</button>
      ${edita && programados.length ? `<h3 class="mt">Programados</h3><div class="grupo">${programados.filter(p => p.semana >= lunesDe(hoyISO())).map(p => `<div class="item" style="cursor:default"><div class="cuerpo"><b>${esc(p.cita)}</b><div class="meta"><span>Semana del ${esc(fmtFecha(p.semana, { corto: true }))}</span></div></div><button class="btn-icono" data-del="${esc(p.id)}">${icono('borrar')}</button></div>`).join('')}</div>` : ''}`;
    $$('[data-n]', ctx.el).forEach(b => b.onclick = () => { nivel = +b.dataset.n; revelar = new Set(); pintar(); });
    $$('[data-w]', ctx.el).forEach(b => b.onclick = () => { revelar.add(+b.dataset.w); pintar(); });
    $('#lo', ctx.el).onclick = () => { localStorage.setItem(clave(v), lo ? '0' : '1'); if (!lo) toast('¡Gloria a Dios! Seguí repasándolo en la semana.'); pintar(); };
    $('#comp', ctx.el).onclick = () => compartirTexto(`Versículo de la semana para memorizar:\n\n«${v.texto}»\n${v.cita}\n\nLa Séptima Trompeta`);
    $$('[data-del]', ctx.el).forEach(b => b.onclick = async () => { try { await db.remove('memoria', b.dataset.del); } catch (er) { toast(mensajeError(er), 'error'); } });
  };
  pintar();
  return db.watch('memoria', { where: [['semana', '>=', sumarDias(lunesDe(hoyISO()), -7)]], orderBy: ['semana', 'asc'], limit: 20 }, l => { programados = l; pintar(); }, () => { programados = []; pintar(); });
}

// ======================= Diario de oración personal =======================
export function vistaDiario(ctx) {
  let lista = null; let ver = 'orando';
  ctx.fab('mas', 'Nueva entrada', () => formularioDiario());
  const pintar = () => {
    if (!lista) { ctx.el.innerHTML = '<div class="cargando"></div>'; return; }
    const l = lista.filter(x => ver === 'orando' ? !x.respondido : x.respondido).sort((a, b) => b.creado - a.creado);
    ctx.el.innerHTML = `
      <div class="tarjeta" style="display:flex;gap:12px;align-items:center"><span style="color:var(--acento)">${icono('candado', 'width="26" height="26"')}</span><p class="texto-2" style="margin:0;font-size:.9rem">Tu diario es privado: sólo vos lo podés leer. Anotá tus pedidos y cómo Dios los respondió.</p></div>
      <div class="pestanas"><button data-v="orando" class="${ver === 'orando' ? 'activo' : ''}">Orando (${lista.filter(x => !x.respondido).length})</button><button data-v="respondido" class="${ver === 'respondido' ? 'activo' : ''}">Respondidos (${lista.filter(x => x.respondido).length})</button></div>
      ${l.length ? l.map(x => `<div class="tarjeta pedido ${x.respondido ? 'respondido' : ''}">
        <div class="tarjeta-titulo"><small class="texto-2">${esc(relativo(x.creado))}</small>${x.respondido ? '<span class="insignia verde">Respondido</span>' : ''}</div>
        ${x.titulo ? `<h3>${esc(x.titulo)}</h3>` : ''}<p class="texto">${esc(x.texto)}</p>
        ${x.respuesta ? `<div class="versiculo" style="margin:8px 0 0"><div class="etiqueta">Cómo respondió Dios${x.fechaRespuesta ? ' · ' + esc(relativo(x.fechaRespuesta)) : ''}</div><p class="pre" style="margin:4px 0 0">${esc(x.respuesta)}</p></div>` : ''}
        <div class="acciones">${!x.respondido ? `<button class="btn chico sec" data-r="${esc(x.id)}">${icono('check')} Dios respondió</button>` : ''}
          <button class="btn-icono" data-e="${esc(x.id)}" aria-label="Editar">${icono('editar')}</button><button class="btn-icono" data-d="${esc(x.id)}" aria-label="Eliminar">${icono('borrar')}</button></div></div>`).join('')
        : `<div class="tarjeta">${vacio(ver === 'orando' ? 'Escribí tu primer pedido. Tocá +.' : 'Cuando Dios responda, marcalo y va a quedar acá como testimonio.', 'libro')}</div>`}`;
    $$('[data-v]', ctx.el).forEach(b => b.onclick = () => { ver = b.dataset.v; pintar(); });
    $$('[data-r]', ctx.el).forEach(b => b.onclick = () => formulario({
      titulo: '¡Dios respondió!', campos: [{ nombre: 'respuesta', etiqueta: '¿Cómo respondió?', tipo: 'textarea' }], boton: 'Guardar',
      alEnviar: async (d) => { try { await db.update('diario', b.dataset.r, { respondido: true, respuesta: d.respuesta, fechaRespuesta: Date.now() }); toast('¡Gloria a Dios!'); } catch (er) { throw new Error(mensajeError(er)); } }
    }));
    $$('[data-e]', ctx.el).forEach(b => b.onclick = () => formularioDiario(lista.find(x => x.id === b.dataset.e)));
    $$('[data-d]', ctx.el).forEach(b => b.onclick = async () => { if (!await confirmar('¿Eliminar esta entrada?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('diario', b.dataset.d); } catch (er) { toast(mensajeError(er), 'error'); } });
  };
  function formularioDiario(x = null) {
    formulario({
      titulo: x ? 'Editar' : 'Nueva entrada',
      campos: [{ nombre: 'titulo', etiqueta: 'Título (opcional)' }, { nombre: 'texto', etiqueta: 'Mi oración', tipo: 'textarea', requerido: true, filas: 6 }],
      valores: x || {},
      alEnviar: async (d) => { try { if (x) await db.update('diario', x.id, d); else await db.add('diario', { ...d, uid: uid(), respondido: false, respuesta: '', creado: Date.now() }); toast('Guardado'); } catch (er) { throw new Error(mensajeError(er)); } }
    });
  }
  pintar();
  return db.watch('diario', { where: [['uid', '==', uid()]] }, l => { lista = l; pintar(); }, () => { lista = []; pintar(); });
}

// ======================= Devocional diario =======================
export function devocionalDeHoy() { return datos.devocionales.find(d => d.fecha === hoyISO()) || null; }

export function vistaDevocionales(ctx) {
  const edita = puede('estudios');
  let anteriores = null;
  if (edita) ctx.fab('mas', 'Escribir devocional', () => formularioDevocional());
  const pintar = () => {
    const hoy = devocionalDeHoy();
    const futuros = datos.devocionales.filter(d => d.fecha > hoyISO());
    ctx.el.innerHTML = `
      ${hoy ? tarjeta(hoy, true) : `<div class="tarjeta">${vacio('Hoy no hay devocional publicado.', 'libro')}</div>`}
      ${edita && futuros.length ? `<h3>Programados</h3><div class="grupo">${futuros.map(d => `<div class="item" data-ed="${esc(d.id)}"><div class="cuerpo"><b>${esc(d.titulo)}</b><div class="meta"><span>${esc(fmtFecha(d.fecha, { corto: true }))}</span></div></div></div>`).join('')}</div>` : ''}
      <h3 class="mt">Anteriores</h3>
      ${!anteriores ? '<div class="cargando"></div>' : anteriores.filter(d => d.fecha < hoyISO()).length ? `<div class="grupo">${anteriores.filter(d => d.fecha < hoyISO()).map(d => `<div class="item" data-ver="${esc(d.id)}"><div class="cuerpo"><b>${esc(d.titulo)}</b><div class="meta"><span>${esc(fmtFecha(d.fecha, { corto: true }))}</span>${d.cita ? `<span>${esc(d.cita)}</span>` : ''}</div></div></div>`).join('')}</div>` : vacio('Todavía no hay devocionales anteriores.', 'libro')}`;
    $$('[data-ver]', ctx.el).forEach(x => x.onclick = () => { const d = anteriores.find(y => y.id === x.dataset.ver); modal({ titulo: fmtFecha(d.fecha), cuerpo: tarjeta(d, false) }); });
    $$('[data-ed]', ctx.el).forEach(x => x.onclick = () => formularioDevocional(datos.devocionales.find(y => y.id === x.dataset.ed)));
    $$('[data-comp]', ctx.el).forEach(b => b.onclick = () => { const d = datos.devocionales.find(y => y.id === b.dataset.comp); compartirTexto(`📖 ${d.titulo}${d.cita ? '\n' + d.cita : ''}\n\n${d.texto}\n\n— ${d.autorNombre}, La Séptima Trompeta`); });
    $$('[data-editar]', ctx.el).forEach(b => b.onclick = () => formularioDevocional(datos.devocionales.find(y => y.id === b.dataset.editar)));
  };
  const tarjeta = (d, principal) => `<div class="tarjeta" ${principal ? 'style="border-color:var(--oro)"' : ''}>
    <span class="insignia oro">${principal ? 'Devocional de hoy' : esc(fmtFecha(d.fecha, { corto: true }))}</span>
    <h2 class="mt">${esc(d.titulo)}</h2>${d.cita ? `<p style="color:var(--acento);font-weight:600">${esc(d.cita)}</p>` : ''}
    <p class="pre" style="font-family:var(--serif);font-size:1.1rem;line-height:1.7">${esc(d.texto)}</p>
    <p class="texto-2" style="margin:0">${esc(d.autorNombre || '')}</p>
    ${principal ? `<div class="acciones"><button class="btn sec chico" data-comp="${esc(d.id)}">${icono('compartir')} Compartir</button>${edita ? `<button class="btn sec chico" data-editar="${esc(d.id)}">${icono('editar')} Editar</button>` : ''}</div>` : ''}</div>`;
  function formularioDevocional(d = null) {
    formulario({
      titulo: d ? 'Editar devocional' : 'Escribir devocional',
      campos: [
        { nombre: 'fecha', etiqueta: 'Día en que se publica', tipo: 'date', requerido: true },
        { nombre: 'titulo', etiqueta: 'Título', requerido: true },
        { nombre: 'cita', etiqueta: 'Cita bíblica' },
        { nombre: 'texto', etiqueta: 'Devocional', tipo: 'textarea', requerido: true, filas: 10 }
      ],
      valores: d || { fecha: hoyISO() },
      extraHtml: d ? `<button type="button" class="btn peligro bloque" id="borrar-dev" style="margin-bottom:10px">${icono('borrar')} Eliminar</button>` : '',
      alMontar: (form, m) => { const b = $('#borrar-dev', form); if (b) b.onclick = async () => { if (!await confirmar('¿Eliminar este devocional?', { ok: 'Eliminar', peligro: true })) return; try { await db.remove('devocionales', d.id); m.cerrar(); toast('Eliminado'); } catch (er) { toast(mensajeError(er), 'error'); } }; },
      alEnviar: async (v) => {
        try {
          if (d && d.fecha !== v.fecha) await db.remove('devocionales', d.id);
          await db.set('devocionales', v.fecha, { ...v, autorId: uid(), autorNombre: miNombre(), creado: d?.creado || Date.now() });
          toast(v.fecha > hoyISO() ? 'Devocional programado' : 'Devocional publicado');
        } catch (er) { throw new Error(mensajeError(er)); }
      }
    });
  }
  pintar();
  const off1 = alCambiar('devocionales', pintar);
  const off2 = db.watch('devocionales', { where: [['fecha', '<=', hoyISO()]], orderBy: ['fecha', 'desc'], limit: 40 }, l => { anteriores = l; pintar(); }, () => { anteriores = []; pintar(); });
  return () => { off1(); off2(); };
}

// ======================= Cadena de oración permanente =======================
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];
export function vistaCadena(ctx) {
  let dia = new Date().getDay();
  const pintar = () => {
    const todos = datos.cadena;
    const cubiertas = new Set(todos.map(c => `${c.dia}_${c.hora}`)).size;
    const mias = todos.filter(c => c.uid === uid()).sort((a, b) => (ORDEN_DIAS.indexOf(a.dia) - ORDEN_DIAS.indexOf(b.dia)) || a.hora - b.hora);
    const delDia = (h) => todos.filter(c => c.dia === dia && c.hora === h);
    ctx.el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">«Orad sin cesar» (1 Tesalonicenses 5:17). Cada hermano toma una o más horas fijas por semana para orar, así la iglesia ora las 24 horas, los 7 días. Te recordamos tu hora cada semana.</p>
      <div class="estadisticas"><div class="estadistica"><b>${cubiertas}<small style="font-size:.9rem;color:var(--texto-2)"> / 168</small></b><span>horas cubiertas por semana</span></div>
        <div class="estadistica"><b>${new Set(todos.map(c => c.uid)).size}</b><span>hermanos en la cadena</span></div></div>
      <div class="barra-cupo" style="height:8px;margin:0 0 16px"><i style="width:${Math.round(cubiertas * 100 / 168)}%"></i></div>
      ${mias.length ? `<div class="tarjeta" style="border-color:var(--oro)"><b>Mis horas de oración</b><div class="personas" style="margin-top:8px">${mias.map(c => `<span class="persona" style="padding-left:10px">${DIAS[c.dia]} ${String(c.hora).padStart(2, '0')}:00</span>`).join('')}</div></div>` : ''}
      <div class="chips">${ORDEN_DIAS.map(d => `<button class="chip ${dia === d ? 'activo' : ''}" data-d="${d}">${DIAS[d].slice(0, 3)} <span style="opacity:.7">${new Set(todos.filter(c => c.dia === d).map(c => c.hora)).size}/24</span></button>`).join('')}</div>
      <div class="grupo">${Array.from({ length: 24 }, (_, h) => {
        const g = delDia(h); const mia = g.some(c => c.uid === uid());
        return `<div class="item" style="cursor:default;padding:10px 14px">
          <span style="font-family:var(--serif);font-weight:700;font-size:1.1rem;min-width:58px;color:${g.length ? 'var(--texto)' : 'var(--texto-2)'}">${String(h).padStart(2, '0')}:00</span>
          <div class="cuerpo"><span class="${g.length ? '' : 'texto-2'}" style="font-size:.9rem">${g.length ? g.map(c => esc(c.nombre.split(' ')[0])).join(', ') : 'Libre'}</span></div>
          <button class="btn chico ${mia ? 'sec' : g.length ? 'borde' : 'oro'}" data-h="${h}">${mia ? 'Dejar' : 'Tomar'}</button></div>`;
      }).join('')}</div>`;
    $$('[data-d]', ctx.el).forEach(b => b.onclick = () => { dia = +b.dataset.d; pintar(); });
    $$('[data-h]', ctx.el).forEach(b => b.onclick = async () => {
      const h = +b.dataset.h; const id = `${dia}_${h}_${uid()}`;
      const mia = datos.cadena.some(c => c.id === id);
      try {
        if (mia) { await db.remove('cadena', id); toast('Dejaste esa hora'); }
        else { await db.set('cadena', id, { dia, hora: h, uid: uid(), nombre: miNombre(), creado: Date.now() }); toast(`Tomaste los ${DIAS[dia]} a las ${String(h).padStart(2, '0')}:00. ¡Dios te bendiga!`); }
      } catch (er) { toast(mensajeError(er), 'error'); }
    });
  };
  pintar();
  return alCambiar('cadena', pintar);
}
