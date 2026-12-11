// Panel de administración
import { db, mensajeError } from '../data.js';
import { datos, uid, esAdmin, esLider, puede, nombreCompleto, ROLES, PERMISOS, alCambiar, listo } from '../store.js';
import { $, $$, esc, icono, modal, formulario, confirmar, toast, avatar, vacio, fmtFecha, hoyISO, relativo, renderCampos, leerFormulario } from '../ui.js';
import { formularioEvento, nombreTipo, detalleEvento } from './comun.js';
import { formularioVigilia } from './vigilias.js';
import { formularioAyuno } from './ayunos.js';
import { formularioAviso } from './avisos.js';
import { formularioEstudio } from './estudios.js';
import { nombreMinisterio, opcionesMinisterios } from './miembros.js';
import { hermanosAusentes } from './asistencia.js';

export default function vistaAdmin(ctx) {
  const pestanas = [
    ['resumen', 'Resumen', true],
    ['usuarios', 'Usuarios', esAdmin()],
    ['ministerios', 'Ministerios', esAdmin()],
    ['asistencias', 'Asistencia', esLider()],
    ['versiculos', 'Versículos', puede('estudios')]
  ].filter(p => p[2]);
  let actual = pestanas.find(p => p[0] === ctx.params[0]) ? ctx.params[0] : 'resumen';
  let busqueda = '';
  const dibujar = () => {
    const pend = datos.usuarios.filter(u => u.estado === 'pendiente').length;
    ctx.el.innerHTML = `<div class="chips">${pestanas.map(([k, t]) => `<button class="chip ${actual === k ? 'activo' : ''}" data-tab="${k}">${t}${k === 'usuarios' && pend ? ` <span class="insignia" style="background:var(--rojo);color:#fff">${pend}</span>` : ''}</button>`).join('')}</div><div id="panel"></div>`;
    $$('[data-tab]', ctx.el).forEach(b => b.onclick = () => { actual = b.dataset.tab; history.replaceState(null, '', '#/admin/' + actual); dibujar(); });
    const panel = $('#panel', ctx.el);
    ({ resumen, usuarios, ministerios, asistencias, versiculos })[actual](panel);
  };

  function resumen(el) {
    const hoy = hoyISO();
    const activos = datos.usuarios.filter(u => u.estado === 'activo').length;
    const pend = datos.usuarios.filter(u => u.estado === 'pendiente').length;
    const prox = datos.eventos.filter(e => e.fecha >= hoy && e.estado !== 'cancelado').length;
    const vig = datos.vigilias.filter(v => (v.fechaFin || v.fecha) >= hoy && v.estado !== 'cancelada').length;
    const pedidos = datos.oracion.filter(p => p.tipo !== 'testimonio' && !p.respondido).length;
    const priv = datos.oracion_privada.filter(p => !p.respondido).length;
    el.innerHTML = `
      <div class="estadisticas">
        <div class="estadistica"><b>${activos}</b><span>Miembros activos</span></div>
        <div class="estadistica"><b>${pend}</b><span>Cuentas por aprobar</span></div>
        <div class="estadistica"><b>${prox}</b><span>Próximas actividades</span></div>
        <div class="estadistica"><b>${vig}</b><span>Vigilias programadas</span></div>
        <div class="estadistica"><b>${pedidos}</b><span>Pedidos de oración activos</span></div>
        ${puede('oracion') ? `<div class="estadistica"><b>${priv}</b><span>Pedidos privados activos</span></div>
          <div class="estadistica"><b>${datos.solicitudes.filter(s => s.estado === 'pendiente').length}</b><span>Pedidos de visita o cita</span></div>` : ''}
        <div class="estadistica"><b>${datos.servicios.filter(s => s.estado === 'cambio' && s.fecha >= hoy).length}</b><span>Servidores que pidieron cambio</span></div>
      </div>
      ${pend && esAdmin() ? `<div class="tarjeta pulsable" id="ir-pend" style="border-color:var(--dorado)"><b>${pend} cuenta${pend > 1 ? 's' : ''} esperando aprobación</b><p class="texto-2" style="margin:0">Tocá para revisarlas.</p></div>` : ''}
      <h3>Acciones rápidas</h3>
      <div class="menu-lista">
        ${puede('eventos') ? `<button data-q="evento">${icono('iglesia')} Crear reunión o culto<span class="flecha">${icono('derecha')}</span></button>` : ''}
        ${puede('vigilias') ? `<button data-q="vigilia">${icono('vigilia')} Organizar una vigilia<span class="flecha">${icono('derecha')}</span></button>` : ''}
        ${puede('ayunos') ? `<button data-q="ayuno">${icono('ayuno')} Convocar un ayuno<span class="flecha">${icono('derecha')}</span></button>` : ''}
        ${puede('avisos') ? `<button data-q="aviso">${icono('megafono')} Publicar un aviso<span class="flecha">${icono('derecha')}</span></button>` : ''}
        ${puede('estudios') ? `<button data-q="estudio">${icono('libro')} Publicar un estudio bíblico<span class="flecha">${icono('derecha')}</span></button>` : ''}
        ${puede('oracion') ? `<a href="#/visitas">${icono('personas')} Visitas y nuevos creyentes<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/citas">${icono('usuario')} Pedidos de visita o cita<span class="flecha">${icono('derecha')}</span></a>` : ''}
        <a href="#/servicios">${icono('lista')} Servidores del culto<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/ofrendas">${icono('corazon')} Datos para ofrendar<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/proyector">${icono('auto')} Modo proyector<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/vigilias">${icono('reloj')} Administrar turnos de vigilias<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/oracion">${icono('oracion')} Gestionar pedidos de oración<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/estudios">${icono('libro')} Administrar estudios bíblicos<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/miembros">${icono('personas')} Directorio de miembros<span class="flecha">${icono('derecha')}</span></a>
      </div>
      ${!esAdmin() ? '<p class="texto-2" style="font-size:.85rem">Como pastor/líder ves las opciones que el administrador te habilitó.</p>' : ''}`;
    const ip = $('#ir-pend', el); if (ip) ip.onclick = () => { actual = 'usuarios'; dibujar(); };
    $$('[data-q]', el).forEach(b => b.onclick = () => ({ evento: () => formularioEvento(), vigilia: () => formularioVigilia(), ayuno: () => formularioAyuno(), aviso: () => formularioAviso(), estudio: () => formularioEstudio() })[b.dataset.q]());
  }

  function usuarios(el) {
    const email = (id) => datos.contactos.find(c => c.id === id)?.email || '';
    const pend = datos.usuarios.filter(u => u.estado === 'pendiente').sort((a, b) => (a.creado || 0) - (b.creado || 0));
    el.innerHTML = `
      ${pend.length ? `<h3>Esperando aprobación</h3>${pend.map(u => `
        <div class="tarjeta" style="border-color:var(--dorado)"><div style="display:flex;gap:10px;align-items:center">${avatar(u)}
          <div style="flex:1;min-width:0"><b>${esc(nombreCompleto(u))}</b><div class="texto-2" style="font-size:.85rem;word-break:break-all">${esc(email(u.id))}</div><small class="texto-2">Registrado ${esc(relativo(u.creado))}</small></div></div>
          <div class="acciones"><button class="btn chico oro" data-ok="${esc(u.id)}">${icono('check')} Aprobar</button><button class="btn chico sec" data-no="${esc(u.id)}">Rechazar</button></div></div>`).join('')}` : ''}
      <h3>Todos los usuarios</h3>
      <div class="buscador">${icono('buscar')}<input class="entrada" id="qu" type="search" placeholder="Buscar…" value="${esc(busqueda)}"></div>
      <div id="lu" class="grupo"></div>`;
    const lista = () => {
      const t = busqueda.toLowerCase();
      const l = datos.usuarios.filter(u => u.estado !== 'pendiente' && (!t || `${nombreCompleto(u)} ${email(u.id)}`.toLowerCase().includes(t)))
        .sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b)));
      $('#lu', el).innerHTML = l.length ? l.map(u => `<div class="item" data-u="${esc(u.id)}" style="align-items:center">${avatar(u)}
        <div class="cuerpo"><b>${esc(nombreCompleto(u))}</b><div class="meta"><span style="word-break:break-all">${esc(email(u.id))}</span></div></div>
        <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end"><span class="insignia ${u.rol === 'admin' ? 'rojo' : u.rol === 'lider' ? 'oro' : ''}">${esc(ROLES[u.rol])}</span>${u.estado !== 'activo' ? `<span class="insignia">${esc(u.estado)}</span>` : ''}</div></div>`).join('') : vacio('No hay usuarios.', 'personas');
      $$('[data-u]', el).forEach(x => x.onclick = () => editarUsuario(x.dataset.u));
    };
    $('#qu', el).addEventListener('input', (e) => { busqueda = e.target.value; lista(); });
    lista();
    $$('[data-ok]', el).forEach(b => b.onclick = async () => {
      try { await db.update('usuarios', b.dataset.ok, { estado: 'activo', aprobadoPor: uid(), aprobado: Date.now() }); toast('Cuenta aprobada'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
    $$('[data-no]', el).forEach(b => b.onclick = async () => {
      if (!await confirmar('¿Rechazar esta cuenta? La persona no podrá usar la aplicación.', { ok: 'Rechazar', peligro: true })) return;
      try { await db.update('usuarios', b.dataset.no, { estado: 'rechazado' }); toast('Cuenta rechazada'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
  }

  function ministerios(el) {
    const ms = datos.ministerios.slice().sort((a, b) => (a.tipo + a.nombre).localeCompare(b.tipo + b.nombre));
    const cuenta = (id) => datos.usuarios.filter(u => u.estado === 'activo' && (u.ministerio === id || u.grupo === id)).length;
    el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">Creá los ministerios (alabanza, jóvenes, intercesión…) y los grupos (células, grupos de casa…). Después asignalos a cada hermano desde Miembros.</p>
      <button class="btn oro bloque" id="nuevo-m">${icono('mas')} Nuevo ministerio o grupo</button>
      <div class="mt">${ms.length ? ms.map(m => `<div class="item" data-m="${esc(m.id)}" style="align-items:center">
        <div class="acceso" style="padding:0;border:0;background:none"><span class="ic">${icono(m.tipo === 'grupo' ? 'grupo' : 'iglesia')}</span></div>
        <div class="cuerpo"><b>${esc(m.nombre)}</b><div class="meta"><span>${m.tipo === 'grupo' ? 'Grupo' : 'Ministerio'}</span><span>${cuenta(m.id)} hermano${cuenta(m.id) === 1 ? '' : 's'}</span>${m.liderNombre ? `<span>Líder: ${esc(m.liderNombre)}</span>` : ''}</div></div></div>`).join('')
        : `<div class="tarjeta">${vacio('Todavía no hay ministerios ni grupos.', 'grupo')}</div>`}</div>`;
    $('#nuevo-m', el).onclick = () => formMinisterio();
    $$('[data-m]', el).forEach(x => x.onclick = () => formMinisterio(datos.ministerios.find(m => m.id === x.dataset.m)));
  }

  function asistencias(el) {
    const hoy = hoyISO();
    const evs = datos.eventos.slice().sort((a, b) => (b.fecha + b.horaInicio).localeCompare(a.fecha + a.horaInicio));
    const prox = evs.filter(e => e.fecha >= hoy).reverse();
    const pas = evs.filter(e => e.fecha < hoy);
    const fila = (e) => {
      const as = datos.asistencias.filter(a => a.eventoId === e.id);
      const si = as.filter(a => a.estado === 'si').length, q = as.filter(a => a.estado === 'quizas').length, no = as.filter(a => a.estado === 'no').length;
      return `<tr data-ev="${esc(e.id)}" style="cursor:pointer"><td><b>${esc(e.titulo)}</b><br><small class="texto-2">${esc(fmtFecha(e.fecha, { corto: true }))} · ${esc(nombreTipo(e.tipo))}</small></td>
        <td class="centro"><span class="insignia verde">${si}</span></td><td class="centro"><span class="insignia">${q}</span></td><td class="centro"><span class="insignia rojo">${no}</span></td></tr>`;
    };
    const tabla = (l) => l.length ? `<div class="tarjeta" style="padding:6px 10px;overflow-x:auto"><table class="tabla"><thead><tr><th>Actividad</th><th>Sí</th><th>Tal vez</th><th>No</th></tr></thead><tbody>${l.map(fila).join('')}</tbody></table></div>` : `<div class="tarjeta">${vacio('Sin actividades.', 'calendario')}</div>`;
    const vigs = datos.vigilias.filter(v => (v.fechaFin || v.fecha) >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
    el.innerHTML = `
      <h3>Próximas actividades</h3>${tabla(prox)}
      <h3>Inscripciones en vigilias</h3>
      ${vigs.length ? vigs.map(v => {
        const ins = datos.inscripciones.filter(i => i.vigiliaId === v.id);
        const conf = ins.filter(i => i.confirmado).length;
        return `<a class="item" href="#/vigilias/${esc(v.id)}" style="text-decoration:none;color:inherit"><div class="cuerpo"><b>${esc(v.titulo)}</b><div class="meta"><span>${esc(fmtFecha(v.fecha, { corto: true }))}</span><span>${ins.length} anotados</span><span>${conf} confirmados</span></div></div>${icono('derecha', 'width="18" height="18"')}</a>`;
      }).join('') : `<div class="tarjeta">${vacio('No hay vigilias próximas.', 'vigilia')}</div>`}
      <h3>Hermanos que no vienen hace 3 semanas</h3>
      ${(() => { const { tomadas, lista } = hermanosAusentes(3);
        if (!tomadas) return `<div class="tarjeta"><p class="texto-2" style="margin:0">Todavía no se tomó asistencia con código. Abrí una actividad el día que se hace y tocá «Mostrar código».</p></div>`;
        return lista.length ? `<p class="texto-2" style="font-size:.85rem">Según ${tomadas} actividad${tomadas > 1 ? 'es' : ''} con asistencia tomada.</p><div class="grupo">${lista.map(({ u, ultima }) => `<div class="item" style="cursor:default">${avatar(u)}<div class="cuerpo"><b>${esc(nombreCompleto(u))}</b><div class="meta"><span>${ultima ? 'Última vez: ' + esc(fmtFecha(ultima, { corto: true })) : 'Sin asistencias registradas'}</span></div></div></div>`).join('')}</div>`
          : `<div class="tarjeta">${vacio('¡Todos vinieron en las últimas 3 semanas!', 'personas')}</div>`; })()}
      <h3>Presentes por actividad</h3>
      ${(() => { const evs = datos.eventos.filter(e => datos.presencias.some(p => p.eventoId === e.id)).sort((a, b) => b.fecha.localeCompare(a.fecha));
        return evs.length ? `<div class="tarjeta" style="padding:6px 10px"><table class="tabla"><thead><tr><th>Actividad</th><th>Presentes</th></tr></thead><tbody>${evs.map(e => `<tr data-ev="${esc(e.id)}" style="cursor:pointer"><td><b>${esc(e.titulo)}</b><br><small class="texto-2">${esc(fmtFecha(e.fecha, { corto: true }))}</small></td><td class="centro"><span class="insignia verde">${datos.presencias.filter(p => p.eventoId === e.id).length}</span></td></tr>`).join('')}</tbody></table></div>` : ''; })()}
      <h3>Ayunos</h3>
      ${datos.ayunos.filter(a => a.fechaFin >= hoy).length ? datos.ayunos.filter(a => a.fechaFin >= hoy).map(a => {
        const xs = datos.ayunantes.filter(x => x.ayunoId === a.id);
        return `<a class="item" href="#/ayunos/${esc(a.id)}" style="text-decoration:none;color:inherit"><div class="cuerpo"><b>${esc(a.titulo)}</b><div class="meta"><span>${esc(fmtFecha(a.fechaInicio, { corto: true }))}</span><span>${xs.length} unidos</span><span>${xs.reduce((s, x) => s + (x.dias || []).length, 0)} días cumplidos</span></div></div>${icono('derecha', 'width="18" height="18"')}</a>`;
      }).join('') : `<div class="tarjeta">${vacio('No hay ayunos convocados.', 'ayuno')}</div>`}
      <h3>Actividades anteriores (últimos 45 días)</h3>${tabla(pas)}`;
    $$('[data-ev]', el).forEach(r => r.onclick = () => detalleEvento(r.dataset.ev));
  }

  function versiculos(el) {
    const l = datos.versiculos.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
    el.innerHTML = `
      <p class="texto-2" style="font-size:.88rem">Si programás un versículo para una fecha, ese día aparece en la pantalla de inicio de todos los hermanos. Los días sin versículo programado se muestra uno de la lista incluida (RVR1960).</p>
      <button class="btn oro bloque" id="nuevo-v">${icono('mas')} Programar versículo</button>
      <div class="mt">${l.length ? l.map(v => `<div class="tarjeta"><div class="tarjeta-titulo"><span class="insignia oro">${esc(fmtFecha(v.fecha, { corto: true }))}</span>
        <button class="btn-icono" data-bv="${esc(v.id)}" aria-label="Eliminar">${icono('borrar')}</button></div>
        <p style="font-family:var(--serif);margin:0">«${esc(v.texto)}»</p><small class="texto-2">${esc(v.cita)} · ${esc(v.version || '')}</small></div>`).join('') : `<div class="tarjeta">${vacio('No hay versículos programados.', 'estrella')}</div>`}</div>`;
    $('#nuevo-v', el).onclick = () => formulario({
      titulo: 'Programar versículo',
      campos: [
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
        { nombre: 'cita', etiqueta: 'Cita', requerido: true, ph: 'Ej.: Apocalipsis 8:2' },
        { nombre: 'texto', etiqueta: 'Texto del versículo', tipo: 'textarea', requerido: true },
        { nombre: 'version', etiqueta: 'Versión', ph: 'RVR1960' }
      ],
      valores: { fecha: hoyISO(), version: 'RVR1960' },
      alEnviar: async (d) => {
        try { await db.set('versiculos', d.fecha, { ...d, autorId: uid(), creado: Date.now() }); toast('Versículo programado'); }
        catch (er) { throw new Error(mensajeError(er)); }
      }
    });
    $$('[data-bv]', el).forEach(b => b.onclick = async () => {
      if (!await confirmar('¿Eliminar este versículo programado?', { ok: 'Eliminar', peligro: true })) return;
      try { await db.remove('versiculos', b.dataset.bv); toast('Versículo eliminado'); } catch (er) { toast(mensajeError(er), 'error'); }
    });
  }

  dibujar();
  if (ctx.params[0] === 'usuarios' && ctx.params[1] && esAdmin()) setTimeout(() => editarUsuario(ctx.params[1]), 60);
  return alCambiar(['presencias', 'solicitudes', 'servicios', 'ayunos', 'ayunantes', 'usuarios', 'ministerios', 'eventos', 'vigilias', 'asistencias', 'inscripciones', 'versiculos', 'contactos', 'oracion', 'oracion_privada'], () => {
    // no redibujar mientras se escribe en el buscador
    if (document.activeElement?.id === 'qu') return;
    dibujar();
  });
}

function editarUsuario(id) {
  const u = datos.usuarios.find(x => x.id === id); if (!u) return;
  const c = datos.contactos.find(x => x.id === id) || {};
  const admins = datos.usuarios.filter(x => x.rol === 'admin' && x.estado === 'activo');
  const campos = [
    { nombre: 'rol', etiqueta: 'Nivel de acceso', tipo: 'select', opciones: Object.entries(ROLES) },
    { nombre: 'estado', etiqueta: 'Estado de la cuenta', tipo: 'select', opciones: [['activo', 'Activa'], ['pendiente', 'Pendiente de aprobación'], ['inactivo', 'Desactivada'], ['rechazado', 'Rechazada']] },
    { nombre: 'funcion', etiqueta: 'Función en la iglesia', ph: 'Ej.: Pastor, Diácono, Maestra de niños…' },
    { nombre: 'ministerio', etiqueta: 'Ministerio', tipo: 'select', opciones: opcionesMinisterios('ministerio') },
    { nombre: 'grupo', etiqueta: 'Grupo', tipo: 'select', opciones: opcionesMinisterios('grupo') }
  ];
  const camposPerm = Object.entries(PERMISOS).map(([k, t]) => ({ nombre: 'p_' + k, etiqueta: t, tipo: 'checkbox' }));
  const valores = { ...u, ...Object.fromEntries(Object.keys(PERMISOS).map(k => ['p_' + k, !!u.permisos?.[k]])) };
  formulario({
    titulo: nombreCompleto(u),
    campos: [...campos, ...camposPerm],
    valores,
    boton: 'Guardar cambios',
    alMontar: (form) => {
      // Mostrar los permisos sólo para pastores/líderes
      const bloque = document.createElement('div');
      bloque.innerHTML = `<p class="texto-2" style="font-size:.85rem;word-break:break-all">${icono('usuario', 'width="14" height="14"')} ${esc(c.email || '')}${c.telefono ? ' · ' + esc(c.telefono) : ''}</p>`;
      form.prepend(bloque);
      const permEls = camposPerm.map(cp => form.elements[cp.nombre].closest('.campo'));
      const titulo = document.createElement('h3'); titulo.textContent = 'Permisos del pastor / líder';
      permEls[0].before(titulo);
      const sel = form.elements.rol;
      const act = () => { const v = sel.value === 'lider'; permEls.forEach(e => e.classList.toggle('oculto', !v)); titulo.classList.toggle('oculto', !v); };
      sel.addEventListener('change', act); act();
    },
    alEnviar: async (d) => {
      if (u.id === uid() && (d.rol !== 'admin' || d.estado !== 'activo') && admins.length <= 1)
        throw new Error('Sos el único administrador: nombrá a otro administrador antes de quitarte el acceso.');
      const permisos = d.rol === 'lider' ? Object.fromEntries(Object.keys(PERMISOS).map(k => [k, !!d['p_' + k]])) : {};
      try {
        await db.update('usuarios', u.id, { rol: d.rol, estado: d.estado, funcion: d.funcion, ministerio: d.ministerio, grupo: d.grupo, permisos });
        toast('Usuario actualizado');
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}

function formMinisterio(m = null) {
  const nuevo = !m;
  formulario({
    titulo: nuevo ? 'Nuevo ministerio o grupo' : 'Editar',
    campos: [
      { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: [['ministerio', 'Ministerio'], ['grupo', 'Grupo']] },
      { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, ph: 'Ej.: Alabanza' },
      { nombre: 'liderId', etiqueta: 'Líder a cargo', tipo: 'select', opciones: [['', 'Sin asignar'], ...datos.usuarios.filter(u => u.estado === 'activo').map(u => [u.id, nombreCompleto(u)])] },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' }
    ],
    valores: m || { tipo: 'ministerio' },
    boton: nuevo ? 'Crear' : 'Guardar',
    extraHtml: !nuevo ? `<button type="button" class="btn peligro bloque" id="borrar-m" style="margin-bottom:10px">${icono('borrar')} Eliminar</button>` : '',
    alMontar: (form, md) => {
      const b = $('#borrar-m', form);
      if (b) b.onclick = async () => {
        if (!await confirmar(`¿Eliminar «${m.nombre}»? Los hermanos asignados quedarán sin este ministerio/grupo.`, { ok: 'Eliminar', peligro: true })) return;
        try {
          const ops = datos.usuarios.filter(u => u.ministerio === m.id || u.grupo === m.id).map(u => ({ op: 'update', col: 'usuarios', id: u.id, data: u.ministerio === m.id ? { ministerio: '' } : { grupo: '' } }));
          await db.batch([...ops, { op: 'delete', col: 'ministerios', id: m.id }]);
          toast('Eliminado'); md.cerrar();
        } catch (er) { toast(mensajeError(er), 'error'); }
      };
    },
    alEnviar: async (d) => {
      const l = datos.usuarios.find(u => u.id === d.liderId);
      const data = { ...d, liderNombre: l ? nombreCompleto(l) : '' };
      try {
        if (nuevo) await db.add('ministerios', { ...data, creado: Date.now() });
        else await db.update('ministerios', m.id, data);
        toast('Guardado');
      } catch (er) { throw new Error(mensajeError(er)); }
    }
  });
}
