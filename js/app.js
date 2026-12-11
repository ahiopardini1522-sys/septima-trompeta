// ==========================================================
//  LA SÉPTIMA TROMPETA — Arranque, sesión y navegación
// ==========================================================
import { initData, auth, db, MODO, mensajeError } from './data.js';
import { IGLESIA } from './config.js';
import { $, $$, icono, esc, toast, cerrarModalSuperior, cerrarTodosLosModales } from './ui.js';
import { sesion, iniciarSincronizacion, detenerSincronizacion, esLider } from './store.js';
import { aplicarTema } from './tema.js';
import { iniciarNotificaciones, detenerNotificaciones, noLeidas, alCambiarHistorial, programarRecordatorios } from './notificaciones.js';
import { pantallaLogin, pantallaPendiente, pantallaCompletarPerfil } from './views/login.js';

import vInicio from './views/inicio.js';
import vCalendario from './views/calendario.js';
import vVigilias from './views/vigilias.js';
import vAyunos from './views/ayunos.js';
import vMas, { vistaProyector } from './views/mas.js';
import './views/asistencia.js';
import { vistaVisitas, vistaCitas } from './views/cuidado.js';
import { vistaServicios, vistaAlabanza } from './views/culto.js';
import { vistaPredicaciones, vistaEncuestas, vistaOfrendas, vistaAyuda, vistaMinisterio } from './views/comunidad.js';
import { vistaLectura, vistaMemoria, vistaDiario, vistaDevocionales, vistaCadena } from './views/crecimiento.js';
import vOracion from './views/oracion.js';
import vPerfil from './views/perfil.js';
import vReuniones from './views/reuniones.js';
import vAvisos from './views/avisos.js';
import vEstudios from './views/estudios.js';
import vMiembros from './views/miembros.js';
import vAdmin from './views/admin.js';
import vNotificaciones from './views/notificaciones.js';

const RUTAS = {
  inicio: { vista: vInicio, titulo: IGLESIA.nombre, nav: 'inicio' },
  calendario: { vista: vCalendario, titulo: 'Calendario', nav: 'calendario' },
  vigilias: { vista: vVigilias, titulo: 'Vigilias', nav: 'vigilias' },
  ayunos: { vista: vAyunos, titulo: 'Ayunos', nav: 'vigilias' },
  mas: { vista: vMas, titulo: 'Todas las secciones', nav: 'perfil' },
  proyector: { vista: vistaProyector, titulo: 'Modo proyector', nav: 'perfil' },
  visitas: { vista: vistaVisitas, titulo: 'Visitas y nuevos creyentes', nav: 'perfil', soloLider: true },
  citas: { vista: vistaCitas, titulo: 'Pedir visita o cita', nav: 'oracion' },
  servicios: { vista: vistaServicios, titulo: 'Servidores del culto', nav: 'calendario' },
  alabanza: { vista: vistaAlabanza, titulo: 'Alabanza', nav: 'calendario' },
  predicaciones: { vista: vistaPredicaciones, titulo: 'Predicaciones', nav: 'inicio' },
  encuestas: { vista: vistaEncuestas, titulo: 'Encuestas', nav: 'inicio' },
  ofrendas: { vista: vistaOfrendas, titulo: 'Ofrendas', nav: 'perfil' },
  ayuda: { vista: vistaAyuda, titulo: 'Ayuda práctica', nav: 'oracion' },
  ministerio: { vista: vistaMinisterio, titulo: 'Ministerios y grupos', nav: 'perfil' },
  lectura: { vista: vistaLectura, titulo: 'La Biblia en un año', nav: 'inicio' },
  memoria: { vista: vistaMemoria, titulo: 'Memorizar', nav: 'inicio' },
  diario: { vista: vistaDiario, titulo: 'Mi diario de oración', nav: 'oracion' },
  devocional: { vista: vistaDevocionales, titulo: 'Devocional', nav: 'inicio' },
  cadena: { vista: vistaCadena, titulo: 'Cadena de oración', nav: 'oracion' },
  oracion: { vista: vOracion, titulo: 'Oración', nav: 'oracion' },
  perfil: { vista: vPerfil, titulo: 'Mi perfil', nav: 'perfil' },
  reuniones: { vista: vReuniones, titulo: 'Reuniones y cultos', nav: 'calendario' },
  avisos: { vista: vAvisos, titulo: 'Avisos y comunicados', nav: 'inicio' },
  estudios: { vista: vEstudios, titulo: 'Estudios bíblicos', nav: 'inicio' },
  miembros: { vista: vMiembros, titulo: 'Miembros', nav: 'perfil' },
  admin: { vista: vAdmin, titulo: 'Administración', nav: 'perfil', soloLider: true },
  notificaciones: { vista: vNotificaciones, titulo: 'Notificaciones', nav: 'inicio' }
};

const app = $('#app');
let limpiarVista = null;
let cancelarPerfil = null;
let rolAnterior = null;
let shellMontado = false;

aplicarTema();

// ---------- Arranque ----------
(async function arrancar() {
  try {
    await initData();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="login"><div class="caja centro"><h2>Sin conexión</h2><p>No se pudo conectar con el servidor de la iglesia. Revisá tu conexión a internet y volvé a abrir la aplicación.</p><button class="btn oro bloque" onclick="location.reload()">Reintentar</button></div></div>`;
    return;
  }
  registrarSW();
  configurarNativo();
  auth.onChange(alCambiarUsuario);
})();

let registrando = false;
export function marcarRegistro(v) { registrando = v; }

async function alCambiarUsuario(u) {
  cancelarPerfil?.(); cancelarPerfil = null;
  sesion.usuario = u;
  if (!u) {
    salirDeLaApp();
    pantallaLogin(app);
    return;
  }
  app.innerHTML = `<div class="splash"><img src="img/logo.svg" alt=""><div class="nombre">${esc(IGLESIA.nombre)}</div><div class="lema">${esc(IGLESIA.lema)}</div></div>`;
  let primera = true;
  cancelarPerfil = db.watchDoc('usuarios', u.uid, (perfil) => {
    sesion.perfil = perfil;
    if (!perfil) {
      if (registrando) return; // el perfil se está creando
      salirDeLaApp();
      pantallaCompletarPerfil(app);
      return;
    }
    if (perfil.tema) aplicarTema(perfil.tema);
    if (perfil.estado !== 'activo') {
      salirDeLaApp();
      pantallaPendiente(app, perfil);
      return;
    }
    if (!shellMontado || rolAnterior !== perfil.rol || JSON.stringify(perfil.permisos || {}) !== sesion._permisosPrev) {
      const cambioRol = shellMontado && rolAnterior && rolAnterior !== perfil.rol;
      rolAnterior = perfil.rol;
      sesion._permisosPrev = JSON.stringify(perfil.permisos || {});
      iniciarSincronizacion();
      iniciarNotificaciones();
      montarShell();
      if (cambioRol) toast('Tus permisos fueron actualizados');
    }
    if (primera) { primera = false; navegar(); }
    else actualizarCabecera();
  }, (e) => {
    salirDeLaApp();
    app.innerHTML = `<div class="login"><div class="caja centro">
      <h2>No se pudo abrir tu cuenta</h2>
      <p class="texto-2">${esc(mensajeError(e))}</p>
      ${e?.code === 'permission-denied' ? '<p class="texto-2" style="font-size:.85rem">Si sos el administrador: revisá que las reglas de Firestore estén publicadas (LEEME.md, paso 3.4).</p>' : ''}
      <button class="btn oro bloque" id="reintentar">Reintentar</button>
      <button class="btn sec bloque mt" id="salir-err">Cerrar sesión</button></div></div>`;
    $('#reintentar').onclick = () => location.reload();
    $('#salir-err').onclick = () => cerrarSesion();
  });
}

function salirDeLaApp() {
  detenerSincronizacion();
  detenerNotificaciones();
  cerrarTodosLosModales();
  limpiarVista?.(); limpiarVista = null;
  shellMontado = false; rolAnterior = null; sesion._permisosPrev = null;
}

export async function cerrarSesion() {
  salirDeLaApp();
  sesion.perfil = null;
  await auth.salir();
  location.hash = '';
}

// ---------- Estructura de la app ----------
function montarShell() {
  shellMontado = true;
  const nav = [
    ['inicio', 'inicio', 'Inicio'],
    ['calendario', 'calendario', 'Calendario'],
    ['vigilias', 'vigilia', 'Vigilias'],
    ['oracion', 'oracion', 'Oración'],
    ['perfil', 'perfil', 'Mi perfil']
  ];
  app.innerHTML = `
    ${MODO === 'local' ? '<div class="aviso-modo">MODO DE PRUEBA · los datos quedan sólo en este dispositivo</div>' : ''}
    <div class="shell">
      <header class="barra">
        <button class="btn-icono atras oculto" id="btn-atras" aria-label="Volver">${icono('izquierda')}</button>
        <img class="logo" src="img/logo.svg" alt="">
        <div class="titulo"><b id="titulo-barra">${esc(IGLESIA.nombre)}</b><small>${esc(IGLESIA.lema)}</small></div>
        <button class="btn-icono" id="btn-notif" aria-label="Notificaciones" style="position:relative">${icono('campana')}<span class="punto oculto" id="punto-notif" style="top:6px;right:6px"></span></button>
      </header>
      <main id="vista"></main>
    </div>
    <div id="fab-root"></div>
    <nav class="nav">${nav.map(([r, ic, t]) => `<a href="#/${r}" data-nav="${r}">${icono(ic)}<span>${t}</span></a>`).join('')}</nav>`;
  $('#btn-notif').onclick = () => { location.hash = '#/notificaciones'; };
  $('#btn-atras').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/inicio');
  alCambiarHistorial(actualizarCabecera);
  actualizarCabecera();
}

function actualizarCabecera() {
  const p = $('#punto-notif'); if (p) p.classList.toggle('oculto', noLeidas() === 0);
}

window.addEventListener('hashchange', () => { if (shellMontado) navegar(); });

function navegar() {
  if (!shellMontado) return;
  cerrarTodosLosModales();
  const partes = (location.hash || '#/inicio').replace(/^#\/?/, '').split('/').filter(Boolean);
  let nombre = partes[0] || 'inicio';
  let ruta = RUTAS[nombre];
  if (!ruta || (ruta.soloLider && !esLider())) { nombre = 'inicio'; ruta = RUTAS.inicio; if (location.hash !== '#/inicio') { location.replace('#/inicio'); return; } }
  limpiarVista?.(); limpiarVista = null;
  $$('.nav a').forEach(a => a.classList.toggle('activo', a.dataset.nav === ruta.nav));
  const principal = ['inicio', 'calendario', 'vigilias', 'oracion', 'perfil'].includes(nombre) && partes.length === 1;
  $('#btn-atras').classList.toggle('oculto', principal);
  $('.barra .logo').classList.add('oculto');
  $('.shell').classList.toggle('portada', nombre === 'inicio');
  $('#titulo-barra').textContent = nombre === 'inicio' ? '' : ruta.titulo;
  $('#fab-root').innerHTML = '';
  const cont = $('#vista');
  cont.className = 'contenido';
  void cont.offsetWidth; // reinicia la animación
  cont.innerHTML = '';
  window.scrollTo(0, 0);
  const ctx = {
    el: cont,
    params: partes.slice(1),
    titulo: (t) => { $('#titulo-barra').textContent = t; },
    fab: (ic, etiqueta, accion) => {
      const r = $('#fab-root');
      if (!ic) { r.innerHTML = ''; return; }
      r.innerHTML = `<button class="fab" aria-label="${esc(etiqueta)}" title="${esc(etiqueta)}">${icono(ic)}</button>`;
      $('.fab', r).onclick = accion;
    }
  };
  try {
    limpiarVista = ruta.vista(ctx) || null;
  } catch (e) {
    console.error(e);
    cont.innerHTML = `<div class="tarjeta"><b>No se pudo abrir esta sección.</b><p class="texto-2">${esc(e.message)}</p></div>`;
  }
}

// ---------- Service worker (web instalable) ----------
function registrarSW() {
  if (window.Capacitor?.isNativePlatform?.()) return;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
    navigator.serviceWorker.addEventListener?.('message', (e) => { if (e.data?.ruta) location.hash = e.data.ruta; });
  }
}

// ---------- Integración con Android (APK) ----------
function configurarNativo() {
  const C = window.Capacitor;
  if (!C?.isNativePlatform?.()) return;
  const App = C.Plugins?.App;
  App?.addListener?.('backButton', () => {
    if (cerrarModalSuperior()) return;
    const h = location.hash || '#/inicio';
    if (h === '#/inicio' || h === '#/' || h === '') App.exitApp();
    else history.back();
  });
  App?.addListener?.('appStateChange', ({ isActive }) => { if (isActive) programarRecordatorios(); });
  try { C.Plugins?.SplashScreen?.hide?.(); } catch { }
}
