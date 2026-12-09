// Ingreso, registro, recuperación de contraseña y cuentas pendientes
import { auth, db, MODO, mensajeError } from '../data.js';
import { IGLESIA } from '../config.js';
import { $, esc, toast, icono } from '../ui.js';
import { marcarRegistro, cerrarSesion } from '../app.js';

function marca() {
  return `<div class="marca"><img src="img/logo.svg" alt="Logo"><h1>${esc(IGLESIA.nombre)}</h1><p>${esc(IGLESIA.lema)}</p></div>`;
}
const avisoLocal = () => MODO === 'local'
  ? `<div class="error-form" style="background:rgba(212,175,55,.15);color:inherit">Modo de prueba local: la cuenta y los datos quedan sólo en este dispositivo.</div>` : '';

export function pantallaLogin(app, modo = 'ingresar') {
  const formularios = {
    ingresar: `<form id="f">
      <h2>Ingresar</h2>
      ${avisoLocal()}
      <div class="error-form oculto"></div>
      <div class="campo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="campo"><label for="pass">Contraseña</label><input id="pass" name="pass" type="password" autocomplete="current-password" required></div>
      <button class="btn oro bloque" type="submit">Ingresar</button>
      <p class="centro mt"><button type="button" class="link" data-ir="recuperar">¿Olvidaste tu contraseña?</button></p>
      <div class="separador"></div>
      <p class="centro">¿Todavía no tenés cuenta?</p>
      <button type="button" class="btn borde bloque" data-ir="registro">Crear mi cuenta</button>
    </form>`,
    registro: `<form id="f">
      <h2>Crear cuenta</h2>
      ${avisoLocal()}
      <div class="error-form oculto"></div>
      <div class="fila">
        <div class="campo"><label for="nombre">Nombre</label><input id="nombre" name="nombre" autocomplete="given-name" required></div>
        <div class="campo"><label for="apellido">Apellido</label><input id="apellido" name="apellido" autocomplete="family-name" required></div>
      </div>
      <div class="campo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="campo"><label for="pass">Contraseña</label><input id="pass" name="pass" type="password" autocomplete="new-password" minlength="6" required><div class="ayuda">Mínimo 6 caracteres.</div></div>
      <div class="campo"><label for="pass2">Repetir contraseña</label><input id="pass2" name="pass2" type="password" autocomplete="new-password" required></div>
      <p class="texto-2" style="font-size:.85rem">Tu cuenta quedará pendiente hasta que un administrador de la iglesia la apruebe.</p>
      <button class="btn oro bloque" type="submit">Registrarme</button>
      <p class="centro mt"><button type="button" class="link" data-ir="ingresar">Ya tengo cuenta</button></p>
    </form>`,
    recuperar: `<form id="f">
      <h2>Recuperar contraseña</h2>
      <p class="texto-2">Te enviaremos un correo con un enlace para crear una contraseña nueva.</p>
      <div class="error-form oculto"></div>
      <div class="campo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <button class="btn oro bloque" type="submit">Enviar correo</button>
      <p class="centro mt"><button type="button" class="link" data-ir="ingresar">Volver a ingresar</button></p>
    </form>`
  };
  app.innerHTML = `<div class="login">${marca()}<div class="caja">${formularios[modo]}</div></div>`;
  app.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => pantallaLogin(app, b.dataset.ir));
  const f = $('#f', app);
  const err = $('.error-form:not([style])', f) || $('.error-form', f);
  const mostrarError = (m) => { err.textContent = m; err.classList.remove('oculto'); };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.classList.add('oculto');
    const v = Object.fromEntries(new FormData(f).entries());
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      if (modo === 'ingresar') {
        if (!v.email || !v.pass) throw new Error('Escribí tu correo y tu contraseña.');
        await auth.ingresar(v.email.trim(), v.pass);
      } else if (modo === 'registro') {
        const nombre = (v.nombre || '').trim(), apellido = (v.apellido || '').trim();
        if (!nombre || !apellido) throw new Error('Escribí tu nombre y apellido.');
        if ((v.pass || '').length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
        if (v.pass !== v.pass2) throw new Error('Las contraseñas no coinciden.');
        marcarRegistro(true);
        let u = null;
        try {
          u = await auth.registrar(v.email.trim(), v.pass);
          await crearPerfil(u, nombre, apellido);
        } catch (er) {
          marcarRegistro(false);
          // la cuenta se creó pero la ficha no: pedir completar datos
          if (u) { pantallaCompletarPerfil(app); toast(mensajeError(er), 'error'); return; }
          throw er;
        }
        marcarRegistro(false);
      } else {
        if (!v.email) throw new Error('Escribí tu correo electrónico.');
        await auth.recuperar(v.email.trim());
        toast('Te enviamos un correo para recuperar la contraseña.');
        pantallaLogin(app, 'ingresar');
      }
    } catch (er) {
      mostrarError(mensajeError(er));
    } finally { btn.disabled = false; }
  });
}

// El primer usuario registrado queda como ADMINISTRADOR. Los demás quedan pendientes de aprobación.
export async function crearPerfil(u, nombre, apellido) {
  const ahora = Date.now();
  const sistema = await db.get('config', 'sistema');
  const base = { nombre, apellido, foto: '', ministerio: '', grupo: '', funcion: '', permisos: {}, creado: ahora };
  if (!sistema) {
    await db.batch([
      { op: 'set', col: 'config', id: 'sistema', data: { fundadorUid: u.uid, creado: ahora } },
      { op: 'set', col: 'usuarios', id: u.uid, data: { ...base, rol: 'admin', estado: 'activo', funcion: 'Administrador' } },
      { op: 'set', col: 'contactos', id: u.uid, data: { email: u.email, telefono: '', visible: false } }
    ]);
  } else {
    await db.batch([
      { op: 'set', col: 'usuarios', id: u.uid, data: { ...base, rol: 'miembro', estado: 'pendiente' } },
      { op: 'set', col: 'contactos', id: u.uid, data: { email: u.email, telefono: '', visible: false } }
    ]);
  }
}

export function pantallaCompletarPerfil(app) {
  app.innerHTML = `<div class="login">${marca()}<div class="caja"><form id="f">
    <h2>Completá tus datos</h2>
    <p class="texto-2">Tu cuenta existe pero falta tu ficha de miembro.</p>
    <div class="error-form oculto"></div>
    <div class="fila">
      <div class="campo"><label for="nombre">Nombre</label><input id="nombre" name="nombre" required></div>
      <div class="campo"><label for="apellido">Apellido</label><input id="apellido" name="apellido" required></div>
    </div>
    <button class="btn oro bloque" type="submit">Guardar</button>
    <p class="centro mt"><button type="button" class="link" id="salir">Cerrar sesión</button></p>
  </form></div></div>`;
  $('#salir', app).onclick = cerrarSesion;
  const f = $('#f', app);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const nombre = f.nombre.value.trim(), apellido = f.apellido.value.trim();
    const err = $('.error-form', f);
    if (!nombre || !apellido) { err.textContent = 'Completá nombre y apellido.'; err.classList.remove('oculto'); return; }
    try { await crearPerfil(auth.usuario(), nombre, apellido); }
    catch (er) { err.textContent = mensajeError(er); err.classList.remove('oculto'); }
  };
}

export function pantallaPendiente(app, perfil) {
  const rechazado = perfil.estado === 'rechazado' || perfil.estado === 'inactivo';
  app.innerHTML = `<div class="login">${marca()}<div class="caja centro">
    <div style="color:var(--acento);margin-bottom:8px">${icono(rechazado ? 'candado' : 'reloj', 'width="48" height="48"')}</div>
    <h2>${rechazado ? 'Cuenta sin acceso' : '¡Bendiciones, ' + esc(perfil.nombre) + '!'}</h2>
    <p class="texto-2">${rechazado
      ? 'Tu cuenta no tiene acceso a la aplicación. Si creés que es un error, hablá con un pastor o administrador de la iglesia.'
      : 'Tu cuenta fue creada y está esperando la aprobación de un administrador de la iglesia. Cuando te habiliten, esta pantalla se actualizará sola.'}</p>
    <button class="btn sec bloque mt" id="salir">${icono('salir')} Cerrar sesión</button>
  </div></div>`;
  $('#salir', app).onclick = cerrarSesion;
}
