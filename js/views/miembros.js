// Directorio de miembros, organizado por ministerios y grupos
import { db, mensajeError } from '../data.js';
import { datos, uid, esLider, esAdmin, nombreCompleto, ROLES, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, toast, avatar, vacio } from '../ui.js';

const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const nombreMinisterio = (id) => datos.ministerios.find(m => m.id === id)?.nombre || '';
export const opcionesMinisterios = (tipo, vacioTxt = 'Ninguno') =>
  [['', vacioTxt], ...datos.ministerios.filter(m => m.tipo === tipo).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(m => [m.id, m.nombre])];

export default function vistaMiembros(ctx) {
  let texto = '';
  let filtro = '';
  ctx.el.innerHTML = `
    <div class="buscador">${icono('buscar')}<input class="entrada" id="q" type="search" placeholder="Buscar hermano por nombre o función…" autocomplete="off"></div>
    <div class="chips" id="chips"></div>
    <div id="lista" class="grupo"></div>`;
  $('#q', ctx.el).addEventListener('input', (e) => { texto = e.target.value; lista(); });
  const chips = () => {
    const ms = datos.ministerios.slice().sort((a, b) => (a.tipo + a.nombre).localeCompare(b.tipo + b.nombre));
    $('#chips', ctx.el).innerHTML = `<button class="chip ${!filtro ? 'activo' : ''}" data-f="">Todos</button>` +
      ms.map(m => `<button class="chip ${filtro === m.id ? 'activo' : ''}" data-f="${esc(m.id)}">${m.tipo === 'grupo' ? '👥 ' : ''}${esc(m.nombre)}</button>`).join('');
    $$('[data-f]', ctx.el).forEach(b => b.onclick = () => { filtro = b.dataset.f; chips(); lista(); });
  };
  const lista = () => {
    const t = sinTildes(texto).trim();
    let l = datos.usuarios.filter(u => u.estado === 'activo');
    if (filtro) l = l.filter(u => u.ministerio === filtro || u.grupo === filtro);
    if (t) l = l.filter(u => sinTildes(`${u.nombre} ${u.apellido} ${u.funcion} ${nombreMinisterio(u.ministerio)}`).includes(t));
    l.sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b)));
    const c = $('#lista', ctx.el);
    c.innerHTML = !listo('usuarios') ? '<div class="cargando"></div>' : (l.length ? `<p class="texto-2" style="font-size:.85rem">${l.length} hermano${l.length === 1 ? '' : 's'}</p>` + l.map(u => `
      <div class="item" data-u="${esc(u.id)}" style="align-items:center">
        ${avatar(u)}
        <div class="cuerpo"><b>${esc(nombreCompleto(u))}</b>
          <div class="meta">${u.funcion ? `<span>${esc(u.funcion)}</span>` : ''}${u.ministerio ? `<span>${esc(nombreMinisterio(u.ministerio))}</span>` : ''}</div></div>
        ${u.rol !== 'miembro' ? `<span class="insignia ${u.rol === 'admin' ? 'rojo' : 'oro'}">${esc(ROLES[u.rol])}</span>` : ''}
      </div>`).join('') : `<div class="tarjeta">${vacio('No se encontraron hermanos.', 'personas')}</div>`);
    $$('[data-u]', c).forEach(el => el.onclick = () => fichaMiembro(el.dataset.u));
  };
  chips(); lista();
  return alCambiar(['usuarios', 'ministerios', 'contactos'], () => { chips(); lista(); });
}

export function fichaMiembro(id) {
  const u = datos.usuarios.find(x => x.id === id); if (!u) return;
  const c = datos.contactos.find(x => x.id === id);
  const tel = c?.telefono && (c.visible || esLider() || id === uid()) ? c.telefono : '';
  const telLimpio = tel.replace(/[^\d+]/g, '');
  const m = modal({
    titulo: 'Ficha del hermano',
    cuerpo: `<div class="perfil-cab">${avatar(u, 'grande')}<h2>${esc(nombreCompleto(u))}</h2>
        <span class="insignia ${u.rol === 'admin' ? 'rojo' : u.rol === 'lider' ? 'oro' : ''}">${esc(ROLES[u.rol] || '')}</span></div>
      <div class="menu-lista mt">
        <div style="padding:12px 16px;border-bottom:1px solid var(--borde)"><small class="texto-2">Función en la iglesia</small><div><b>${esc(u.funcion || '—')}</b></div></div>
        <div style="padding:12px 16px;border-bottom:1px solid var(--borde)"><small class="texto-2">Ministerio</small><div><b>${esc(nombreMinisterio(u.ministerio) || '—')}</b></div></div>
        <div style="padding:12px 16px"><small class="texto-2">Grupo</small><div><b>${esc(nombreMinisterio(u.grupo) || '—')}</b></div></div>
      </div>
      ${tel ? `<div class="acciones"><a class="btn sec" href="tel:${esc(telLimpio)}">${icono('telefono')} Llamar</a>
        <a class="btn sec" href="https://wa.me/${esc(telLimpio.replace('+', ''))}" target="_blank" rel="noopener">WhatsApp</a></div>
        <p class="texto-2" style="font-size:.8rem;margin-top:6px">${esc(tel)}${!c.visible ? ' · visible sólo para líderes' : ''}</p>` : '<p class="texto-2" style="font-size:.85rem">El teléfono no es público.</p>'}
      ${esLider() ? `<div class="acciones"><button class="btn borde bloque" data-x="asignar">${icono('grupo')} Asignar ministerio y grupo</button></div>` : ''}
      ${esAdmin() ? `<div class="acciones"><a class="btn sec bloque" href="#/admin/usuarios/${esc(u.id)}">${icono('escudo')} Administrar usuario</a></div>` : ''}`
  });
  const b = $('[data-x="asignar"]', m.el);
  if (b) b.onclick = () => {
    m.cerrar();
    setTimeout(() => formulario({
      titulo: 'Ministerio y grupo',
      campos: [
        { nombre: 'ministerio', etiqueta: 'Ministerio', tipo: 'select', opciones: opcionesMinisterios('ministerio') },
        { nombre: 'grupo', etiqueta: 'Grupo', tipo: 'select', opciones: opcionesMinisterios('grupo') }
      ],
      valores: u,
      alEnviar: async (d) => {
        try { await db.update('usuarios', u.id, { ministerio: d.ministerio, grupo: d.grupo }); toast('Asignación guardada'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    }), 200);
  };
}
