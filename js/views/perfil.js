// Mi perfil: datos, foto, tema, notificaciones, mis turnos y menú
import { db, auth, MODO, mensajeError } from '../data.js';
import { datos, sesion, uid, esLider, ROLES, nombreCompleto, alCambiar } from '../store.js';
import { $, $$, esc, icono, formulario, toast, avatar, comprimirImagen, fmtFecha, fmtDT, confirmar , MESES } from '../ui.js';
import { aplicarTema, temaGuardado } from '../tema.js';
import { preferencias, guardarPreferencias, estadoPermiso, pedirPermiso, notificar } from '../notificaciones.js';
import { nombreMinisterio } from './miembros.js';
import { cerrarSesion } from '../app.js';

export default function vistaPerfil(ctx) {
  const dibujar = async () => {
    const p = sesion.perfil;
    const c = datos.contactos.find(x => x.id === uid()) || await db.get('contactos', uid()).catch(() => null) || {};
    const tema = temaGuardado();
    const pref = preferencias();
    const permiso = await estadoPermiso();
    const misTurnos = datos.inscripciones.filter(i => i.uid === uid())
      .map(i => ({ i, t: datos.turnos.find(t => t.id === i.turnoId), v: datos.vigilias.find(v => v.id === i.vigiliaId) }))
      .filter(x => x.t && x.v && (x.v.fechaFin || x.v.fecha) >= new Date().toISOString().slice(0, 10))
      .sort((a, b) => a.t.inicio.localeCompare(b.t.inicio));
    ctx.el.innerHTML = `
      <div class="perfil-cab">
        <label class="cambiar-foto" title="Cambiar foto">${avatar(p, 'grande')}<span class="lapiz">${icono('camara')}</span>
          <input type="file" accept="image/*" id="foto" class="oculto"></label>
        <h1 style="margin-bottom:4px">${esc(nombreCompleto(p))}</h1>
        <span class="insignia ${p.rol === 'admin' ? 'rojo' : p.rol === 'lider' ? 'oro' : ''}">${esc(ROLES[p.rol])}</span>
        ${p.funcion && p.funcion !== ROLES[p.rol] ? `<span class="insignia">${esc(p.funcion)}</span>` : ''}
        <p class="texto-2" style="margin-top:6px;font-size:.88rem">${esc(sesion.usuario?.email || '')}</p>
        ${p.foto ? '<button class="link" id="quitar-foto">Quitar foto</button>' : ''}
      </div>

      <div class="tarjeta">
        <div class="tarjeta-titulo"><h3>Mis datos</h3><button class="btn sec chico" id="editar">${icono('editar')} Editar</button></div>
        <p style="margin:0"><span class="texto-2">Cumpleaños:</span> ${p.cumple ? esc(+p.cumple.slice(3) + ' de ' + MESES[+p.cumple.slice(0, 2) - 1]) : '—'}</p>
        <p style="margin:0"><span class="texto-2">Ministerio:</span> ${esc(nombreMinisterio(p.ministerio) || '—')}</p>
        <p style="margin:0"><span class="texto-2">Grupo:</span> ${esc(nombreMinisterio(p.grupo) || '—')}</p>
        <p style="margin:0"><span class="texto-2">Teléfono:</span> ${esc(c.telefono || '—')} ${c.telefono ? `<span class="insignia">${c.visible ? 'visible para los hermanos' : 'sólo líderes'}</span>` : ''}</p>
      </div>

      ${misTurnos.length ? `<div class="tarjeta"><h3>Mis turnos de vigilia</h3>
        ${misTurnos.map(({ i, t, v }) => `<a class="semana-ev" href="#/vigilias/${esc(v.id)}" style="text-decoration:none;color:inherit"><span class="hora">${fmtDT(t.inicio)}</span><span>${esc(v.titulo)} · ${esc(fmtFecha(v.fecha, { corto: true }))}</span>${i.confirmado ? '<span class="insignia verde" style="margin-left:auto">✓</span>' : ''}</a>`).join('')}
      </div>` : ''}

      <div class="tarjeta">
        <h3>Apariencia</h3>
        <div class="selector-tema">
          <button data-tema="claro" class="${tema === 'claro' ? 'activo' : ''}">${icono('sol')}Claro</button>
          <button data-tema="oscuro" class="${tema === 'oscuro' ? 'activo' : ''}">${icono('luna')}Oscuro</button>
          <button data-tema="auto" class="${tema === 'auto' ? 'activo' : ''}">${icono('auto')}Automático</button>
        </div>
        <p class="texto-2" style="font-size:.8rem;margin:8px 0 0">Automático usa la configuración de tu teléfono.</p>
      </div>

      <div class="tarjeta">
        <h3>Notificaciones</h3>
        ${permiso !== 'granted' ? `<div class="error-form" style="background:rgba(212,175,55,.15);color:inherit">${permiso === 'no-soportado' ? 'Este navegador no admite notificaciones. Instalá la app Android para recibirlas.' : permiso === 'denied' ? 'Las notificaciones están bloqueadas. Activalas desde los ajustes del teléfono para esta app.' : 'Activá las notificaciones para recibir avisos y recordatorios.'}</div>
          ${permiso === 'default' ? '<button class="btn oro bloque" id="permiso" style="margin-bottom:12px">Activar notificaciones</button>' : ''}` : ''}
        <label class="check"><input type="checkbox" data-pref="activadas" ${pref.activadas ? 'checked' : ''}> Recibir notificaciones</label>
        <label class="check"><input type="checkbox" data-pref="avisos" ${pref.avisos ? 'checked' : ''}> Avisos y comunicados</label>
        <label class="check"><input type="checkbox" data-pref="actividades" ${pref.actividades ? 'checked' : ''}> Nuevas actividades, vigilias y cambios</label>
        <label class="check"><input type="checkbox" data-pref="recordatorios" ${pref.recordatorios ? 'checked' : ''}> Recordatorios antes de cada actividad</label>
        <div class="fila mt">
          <div class="campo"><label>Avisarme</label><select class="entrada" data-pref="minutos">
            ${[[15, '15 min antes'], [30, '30 min antes'], [60, '1 hora antes'], [120, '2 horas antes'], [1440, '1 día antes']].map(([v, t]) => `<option value="${v}" ${Number(pref.minutos) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="campo"><label>Reuniones</label><select class="entrada" data-pref="eventos">
            <option value="todos" ${pref.eventos === 'todos' ? 'selected' : ''}>Todas</option>
            <option value="confirmados" ${pref.eventos === 'confirmados' ? 'selected' : ''}>Sólo las que confirmé</option></select></div>
        </div>
        <button class="btn sec chico" id="probar">${icono('campana')} Probar notificación</button>
      </div>

      <h3 style="margin:18px 2px 8px">Más secciones</h3>
      <div class="menu-lista">
        <a href="#/mas">${icono('grupo')} Todas las secciones<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/servicios">${icono('lista')} Mis servicios<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/diario">${icono('candado')} Mi diario de oración<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/lectura">${icono('estrella')} La Biblia en un año<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/reuniones">${icono('iglesia')} Reuniones y cultos<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/avisos">${icono('megafono')} Avisos y comunicados<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/estudios">${icono('libro')} Estudios bíblicos<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/miembros">${icono('personas')} Miembros<span class="flecha">${icono('derecha')}</span></a>
        <a href="#/notificaciones">${icono('campana')} Notificaciones<span class="flecha">${icono('derecha')}</span></a>
        ${esLider() ? `<a href="#/admin">${icono('escudo')} Administración<span class="flecha">${icono('derecha')}</span></a>` : ''}
      </div>
      <div class="menu-lista">
        <button id="cambiar-pass">${icono('candado')} Cambiar contraseña</button>
        <button id="salir" style="color:var(--rojo)">${icono('salir')} Cerrar sesión</button>
      </div>
      <p class="centro texto-2" style="font-size:.78rem">LA SÉPTIMA TROMPETA · versión 1.0${MODO === 'local' ? ' · modo de prueba local' : ''}</p>`;

    $('#foto', ctx.el).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const url = await comprimirImagen(f); await db.update('usuarios', uid(), { foto: url }); toast('Foto actualizada'); }
      catch (er) { toast(mensajeError(er), 'error'); }
    };
    const qf = $('#quitar-foto', ctx.el);
    if (qf) qf.onclick = async () => { try { await db.update('usuarios', uid(), { foto: '' }); toast('Foto quitada'); } catch (er) { toast(mensajeError(er), 'error'); } };
    $('#editar', ctx.el).onclick = () => formulario({
      titulo: 'Mis datos',
      campos: [
        { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, fila: true },
        { nombre: 'apellido', etiqueta: 'Apellido', requerido: true, fila: true },
        { nombre: 'telefono', etiqueta: 'Teléfono (opcional)', tipo: 'tel', ph: '+54 9 11 1234 5678' },
        { nombre: 'visible', etiqueta: 'Mostrar mi teléfono a todos los hermanos', tipo: 'checkbox', ayuda: 'Si no lo marcás, sólo lo ven los pastores y líderes.' },
        { nombre: 'cumpleDia', etiqueta: 'Día de cumpleaños', tipo: 'select', opciones: [['', '—'], ...Array.from({ length: 31 }, (_, i) => [String(i + 1).padStart(2, '0'), String(i + 1)])], fila: true },
        { nombre: 'cumpleMes', etiqueta: 'Mes', tipo: 'select', opciones: [['', '—'], ...MESES.map((m, i) => [String(i + 1).padStart(2, '0'), m])], fila: true, ayuda: 'Sin el año. La iglesia te va a saludar ese día.' }
      ],
      valores: { nombre: p.nombre, apellido: p.apellido, telefono: c.telefono || '', visible: !!c.visible, cumpleMes: (p.cumple || '').slice(0, 2), cumpleDia: (p.cumple || '').slice(3) },
      alEnviar: async (d) => {
        try {
          await db.batch([
            { op: 'update', col: 'usuarios', id: uid(), data: { nombre: d.nombre, apellido: d.apellido, cumple: d.cumpleDia && d.cumpleMes ? `${d.cumpleMes}-${d.cumpleDia}` : '' } },
            { op: 'set', col: 'contactos', id: uid(), data: { telefono: d.telefono, visible: !!d.visible, email: sesion.usuario?.email || c.email || '' }, merge: true }
          ]);
          toast('Datos guardados');
          dibujar();
        } catch (er) { throw new Error(mensajeError(er)); }
      }
    });
    $$('[data-tema]', ctx.el).forEach(b => b.onclick = async () => {
      aplicarTema(b.dataset.tema);
      $$('[data-tema]', ctx.el).forEach(x => x.classList.toggle('activo', x === b));
      try { await db.update('usuarios', uid(), { tema: b.dataset.tema }); } catch { }
    });
    $$('[data-pref]', ctx.el).forEach(el => el.onchange = () => {
      const k = el.dataset.pref;
      guardarPreferencias({ [k]: el.type === 'checkbox' ? el.checked : (k === 'minutos' ? Number(el.value) : el.value) });
      toast('Preferencia guardada');
    });
    const bp = $('#permiso', ctx.el);
    if (bp) bp.onclick = async () => { const r = await pedirPermiso(); toast(r === 'granted' ? 'Notificaciones activadas' : 'No se activaron las notificaciones', r === 'granted' ? 'ok' : 'error'); dibujar(); };
    $('#probar', ctx.el).onclick = () => { notificar('La Séptima Trompeta', 'Las notificaciones funcionan correctamente. ¡Dios te bendiga!', { ruta: '#/perfil' }); toast('Notificación enviada'); };
    $('#cambiar-pass', ctx.el).onclick = async () => {
      if (!await confirmar(`Te enviaremos un correo a ${sesion.usuario?.email} para crear una contraseña nueva.`, { ok: 'Enviar correo', titulo: 'Cambiar contraseña' })) return;
      try { await auth.recuperar(sesion.usuario.email); toast('Revisá tu correo electrónico'); } catch (er) { toast(mensajeError(er), 'error'); }
    };
    $('#salir', ctx.el).onclick = async () => { if (await confirmar('¿Cerrar sesión en este dispositivo?', { ok: 'Cerrar sesión' })) cerrarSesion(); };
  };
  dibujar();
  const firma = () => JSON.stringify([
    datos.usuarios.find(u => u.id === uid()) || sesion.perfil,
    datos.contactos.find(c => c.id === uid()),
    datos.inscripciones.filter(i => i.uid === uid()),
    datos.turnos.length
  ]);
  let ultimo = firma();
  return alCambiar(['usuarios', 'inscripciones', 'turnos', 'contactos'], () => {
    const ahora = firma();
    if (ahora !== ultimo) { ultimo = ahora; setTimeout(dibujar, 30); }
  });
}
