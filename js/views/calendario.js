// Calendario mensual y semanal
import { alCambiar, actividadesDelDia, puede } from '../store.js';
import { $, $$, esc, icono, hoyISO, parseISO, sumarDias, isoDe, MESES, DIAS, DIAS_CORTOS, fmtFecha, vacio } from '../ui.js';
import { itemActividad, conectarActividades, formularioEvento } from './comun.js';
import { formularioVigilia } from './vigilias.js';
import { formularioAyuno } from './ayunos.js';
import { modal } from '../ui.js';

let modoGuardado = 'mes';

export default function vistaCalendario(ctx) {
  const hoy = hoyISO();
  let sel = /^\d{4}-\d{2}-\d{2}$/.test(ctx.params[0] || '') ? ctx.params[0] : hoy;
  let cursor = sel;
  let modo = modoGuardado;

  if (puede('eventos') || puede('vigilias') || puede('ayunos')) {
    ctx.fab('mas', 'Nueva actividad', () => {
      const opciones = [];
      if (puede('eventos')) opciones.push(['evento', 'Reunión, culto o actividad', 'iglesia']);
      if (puede('vigilias')) opciones.push(['vigilia', 'Vigilia', 'vigilia']);
      if (puede('ayunos')) opciones.push(['ayuno', 'Ayuno', 'ayuno']);
      const abrir = (k) => k === 'evento' ? formularioEvento(null, sel) : k === 'vigilia' ? formularioVigilia(null, sel) : formularioAyuno(null, sel);
      if (opciones.length === 1) return abrir(opciones[0][0]);
      const m = modal({
        titulo: '¿Qué querés crear?',
        cuerpo: `<div class="menu-lista">${opciones.map(([k, t, ic]) => `<button data-k="${k}">${icono(ic)} ${t}<span class="flecha">${icono('derecha')}</span></button>`).join('')}</div>`
      });
      $$('[data-k]', m.el).forEach(b => b.onclick = () => { m.cerrar(); setTimeout(() => abrir(b.dataset.k), 200); });
    });
  }

  const dibujar = () => {
    const c = parseISO(cursor);
    let cab, cuerpo;
    if (modo === 'mes') {
      cab = `${MESES[c.getMonth()]} ${c.getFullYear()}`;
      const primero = new Date(c.getFullYear(), c.getMonth(), 1);
      const inicio = sumarDias(isoDe(primero), -((primero.getDay() + 6) % 7));
      const celdas = Array.from({ length: 42 }, (_, i) => sumarDias(inicio, i));
      const ultimaFila = celdas.slice(35).every(d => parseISO(d).getMonth() !== c.getMonth());
      cuerpo = `<div class="cal-grilla">
        ${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(d => `<div class="cal-dia-nombre">${d}</div>`).join('')}
        ${celdas.slice(0, ultimaFila ? 35 : 42).map(d => {
          const acts = actividadesDelDia(d);
          const fuera = parseISO(d).getMonth() !== c.getMonth();
          return `<button class="cal-dia ${fuera ? 'fuera' : ''} ${d === hoy ? 'hoy' : ''} ${d === sel ? 'sel' : ''}" data-d="${d}" aria-label="${fmtFecha(d)}">
            ${parseISO(d).getDate()}
            <span class="cal-puntos">${acts.slice(0, 3).map(a => `<i class="${a._tipo === 'vigilia' ? 'v' : a._tipo === 'ayuno' ? 'a' : ''}"></i>`).join('')}</span></button>`;
        }).join('')}
      </div>`;
    } else {
      const lunes = sumarDias(cursor, -((c.getDay() + 6) % 7));
      const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
      const fin = parseISO(dias[6]);
      cab = `${parseISO(lunes).getDate()} ${MESES[parseISO(lunes).getMonth()].slice(0, 3)} – ${fin.getDate()} ${MESES[fin.getMonth()].slice(0, 3)}`;
      cuerpo = `<div class="semana">${dias.map(d => {
        const acts = actividadesDelDia(d);
        return `<div class="semana-dia ${d === hoy ? 'hoy' : ''}"><h3>${DIAS[parseISO(d).getDay()]} ${parseISO(d).getDate()}</h3>
          ${acts.length ? acts.map(a => `<div class="semana-ev" data-abrir="${a._tipo}" data-id="${esc(a.id)}"><span class="hora">${esc(a.horaInicio)}</span><span>${esc(a.titulo)}</span>${a._tipo === 'vigilia' ? '<span class="insignia azul" style="margin-left:auto">Vigilia</span>' : a._tipo === 'ayuno' ? '<span class="insignia" style="margin-left:auto">Ayuno</span>' : ''}</div>`).join('') : '<span class="texto-2" style="font-size:.85rem">Sin actividades</span>'}
        </div>`;
      }).join('')}</div>`;
    }
    const delDia = actividadesDelDia(sel);
    ctx.el.innerHTML = `
      <div class="pestanas"><button data-modo="mes" class="${modo === 'mes' ? 'activo' : ''}">Mes</button><button data-modo="semana" class="${modo === 'semana' ? 'activo' : ''}">Semana</button></div>
      <div class="cal-cab">
        <button class="btn-icono" id="ant" aria-label="Anterior">${icono('izquierda')}</button>
        <h2>${esc(cab)}</h2>
        <button class="btn-icono" id="sig" aria-label="Siguiente">${icono('derecha')}</button>
      </div>
      <div class="tarjeta" style="padding:10px">${cuerpo}</div>
      <div class="acciones" style="justify-content:center;margin-top:-4px;margin-bottom:6px"><button class="btn sec chico" id="ir-hoy">Hoy</button></div>
      ${modo === 'mes' ? `<div class="seccion-titulo"><h2>${esc(fmtFecha(sel).replace(/^./, c => c.toUpperCase()))}</h2></div>
      <div id="lista-dia" class="grupo">${delDia.length ? delDia.map(itemActividad).join('') : `<div class="tarjeta">${vacio('No hay actividades este día.', 'calendario')}</div>`}</div>` : ''}
      <p class="texto-2 centro" style="font-size:.8rem"><span class="cal-puntos" style="display:inline-flex;vertical-align:middle"><i></i></span> Reuniones y cultos &nbsp; <span class="cal-puntos" style="display:inline-flex;vertical-align:middle"><i class="v"></i></span> Vigilias &nbsp; <span class="cal-puntos" style="display:inline-flex;vertical-align:middle"><i class="a"></i></span> Ayunos</p>`;

    $$('[data-modo]', ctx.el).forEach(b => b.onclick = () => { modo = modoGuardado = b.dataset.modo; cursor = sel; dibujar(); });
    $('#ant', ctx.el).onclick = () => mover(-1);
    $('#sig', ctx.el).onclick = () => mover(1);
    $('#ir-hoy', ctx.el).onclick = () => { sel = cursor = hoy; dibujar(); };
    $$('[data-d]', ctx.el).forEach(b => b.onclick = () => { sel = b.dataset.d; dibujar(); });
    conectarActividades(ctx.el);
  };
  const mover = (n) => {
    if (modo === 'mes') { const c = parseISO(cursor); const d = new Date(c.getFullYear(), c.getMonth() + n, 1); cursor = isoDe(d); }
    else cursor = sumarDias(cursor, 7 * n);
    dibujar();
  };
  dibujar();
  return alCambiar(['eventos', 'vigilias', 'asistencias', 'ayunos', 'ayunantes'], dibujar);
}
