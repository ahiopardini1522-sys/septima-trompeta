// ==========================================================
//  Estado compartido y sincronización en tiempo real
//  Escucha las colecciones principales; cuando alguien cambia
//  algo, todos los teléfonos se actualizan solos.
// ==========================================================
import { db } from './data.js';
import { hoyISO, sumarDias } from './ui.js';

export const sesion = { usuario: null, perfil: null };

export const ROLES = { admin: 'Administrador', lider: 'Pastor / Líder', miembro: 'Miembro' };
export const PERMISOS = {
  eventos: 'Organizar reuniones y cultos',
  vigilias: 'Organizar vigilias y turnos',
  ayunos: 'Convocar ayunos',
  avisos: 'Publicar avisos y comunicados',
  oracion: 'Cuidado pastoral: pedidos privados, visitas, citas y nuevos creyentes',
  alabanza: 'Repertorio y listas de alabanza',
  estudios: 'Publicar estudios bíblicos y versículos'
};

export const esAdmin = () => sesion.perfil?.rol === 'admin';
export const esLider = () => ['admin', 'lider'].includes(sesion.perfil?.rol);
export const puede = (p) => esAdmin() || (sesion.perfil?.rol === 'lider' && !!sesion.perfil?.permisos?.[p]);
export const uid = () => sesion.usuario?.uid;
export const nombreCompleto = (u) => u ? `${u.nombre || ''} ${u.apellido || ''}`.trim() : '';
export const miNombre = () => nombreCompleto(sesion.perfil);

// ---------- Datos sincronizados ----------
export const datos = {
  eventos: [], vigilias: [], turnos: [], ayunos: [], ayunantes: [],
  servicios: [], presencias: [], solicitudes: [], devocionales: [], cadena: [], inscriptos: [], inscripciones: [], avisos: [],
  oracion: [], oracion_privada: [], asistencias: [], ministerios: [],
  usuarios: [], contactos: [], versiculos: []
};
const oyentes = {};
const cargados = new Set();
let cancelaciones = [];

export function alCambiar(claves, fn) {
  const ks = Array.isArray(claves) ? claves : [claves];
  ks.forEach(k => (oyentes[k] ||= new Set()).add(fn));
  return () => ks.forEach(k => oyentes[k]?.delete(fn));
}
function emitir(k) {
  oyentes[k]?.forEach(fn => { try { fn(k); } catch (e) { console.error(e); } });
  oyentes['*']?.forEach(fn => { try { fn(k); } catch (e) { console.error(e); } });
}
export const listo = (k) => cargados.has(k);

export function usuarioPorId(id) { return datos.usuarios.find(u => u.id === id) || null; }

export function iniciarSincronizacion() {
  detenerSincronizacion();
  const desde = sumarDias(hoyISO(), -45);
  const yo = uid();
  const escuchar = (clave, col, opts) => {
    const c = db.watch(col, opts, lista => { datos[clave] = lista; cargados.add(clave); emitir(clave); },
      () => { cargados.add(clave); emitir(clave); });
    cancelaciones.push(c);
  };
  escuchar('eventos', 'eventos', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('vigilias', 'vigilias', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('turnos', 'turnos', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('inscripciones', 'inscripciones', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('ayunos', 'ayunos', { where: [['fechaFin', '>=', desde]], orderBy: ['fechaFin', 'asc'] });
  escuchar('ayunantes', 'ayunantes', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('servicios', 'servicios', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('inscriptos', 'inscriptos', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  escuchar('devocionales', 'devocionales', { where: [['fecha', '>=', sumarDias(hoyISO(), -1)]], orderBy: ['fecha', 'asc'], limit: 14 });
  escuchar('cadena', 'cadena', {});
  if (esLider()) escuchar('presencias', 'presencias', { where: [['fecha', '>=', sumarDias(hoyISO(), -90)]], orderBy: ['fecha', 'asc'] });
  else escuchar('presencias', 'presencias', { where: [['uid', '==', yo]] });
  if (puede('oracion')) escuchar('solicitudes', 'solicitudes', { orderBy: ['creado', 'desc'], limit: 100 });
  else escuchar('solicitudes', 'solicitudes', { where: [['uid', '==', yo]] });
  escuchar('avisos', 'avisos', { orderBy: ['creado', 'desc'], limit: 60 });
  escuchar('oracion', 'oracion', { orderBy: ['creado', 'desc'], limit: 150 });
  escuchar('ministerios', 'ministerios', {});
  escuchar('usuarios', 'usuarios', {});
  escuchar('versiculos', 'versiculos', { where: [['fecha', '>=', sumarDias(hoyISO(), -1)]], orderBy: ['fecha', 'asc'], limit: 60 });
  if (puede('oracion')) escuchar('oracion_privada', 'oracion_privada', { orderBy: ['creado', 'desc'], limit: 150 });
  else escuchar('oracion_privada', 'oracion_privada', { where: [['autorId', '==', yo]] });
  if (esLider()) escuchar('asistencias', 'asistencias', { where: [['fecha', '>=', desde]], orderBy: ['fecha', 'asc'] });
  else escuchar('asistencias', 'asistencias', { where: [['uid', '==', yo]] });
  if (esLider()) escuchar('contactos', 'contactos', {});
  else escuchar('contactos', 'contactos', { where: [['visible', '==', true]] });
}

export function detenerSincronizacion() {
  cancelaciones.forEach(c => { try { c(); } catch { } });
  cancelaciones = [];
  cargados.clear();
  Object.keys(datos).forEach(k => { datos[k] = []; });
}

// ---------- Consultas útiles ----------
export function actividadesDelDia(iso) {
  const ev = datos.eventos.filter(e => e.fecha === iso && e.estado !== 'cancelado')
    .map(e => ({ ...e, _tipo: 'evento' }));
  const vg = datos.vigilias.filter(v => v.fecha === iso && v.estado !== 'cancelada')
    .map(v => ({ ...v, _tipo: 'vigilia' }));
  const ay = datos.ayunos.filter(a => a.estado !== 'cancelado' && a.fechaInicio <= iso && a.fechaFin >= iso)
    .map(a => ({ ...a, fecha: a.fechaInicio, _tipo: 'ayuno', horaInicio: iso === a.fechaInicio ? a.horaInicio : '00:00' }));
  return [...ay, ...ev, ...vg].sort((a, b) => (a.horaInicio || '').localeCompare(b.horaInicio || ''));
}

export function ayunosVigentes() {
  const hoy = hoyISO();
  return datos.ayunos.filter(a => a.estado !== 'cancelado' && a.fechaFin >= hoy && a.fechaInicio <= sumarDias(hoy, 7))
    .sort((a, b) => (a.fechaInicio + a.horaInicio).localeCompare(b.fechaInicio + b.horaInicio));
}

export function proximasActividades(limite = 5) {
  const hoy = hoyISO();
  const ahora = new Date();
  const hh = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  const futuras = (x) => x.fecha > hoy || (x.fecha === hoy && (x.horaFin || x.horaInicio || '23:59') >= hh);
  const ev = datos.eventos.filter(e => e.estado !== 'cancelado' && futuras(e)).map(e => ({ ...e, _tipo: 'evento' }));
  const vg = datos.vigilias.filter(v => v.estado !== 'cancelada' && (v.fecha >= hoy)).map(v => ({ ...v, _tipo: 'vigilia' }));
  return [...ev, ...vg]
    .sort((a, b) => (a.fecha + (a.horaInicio || '')).localeCompare(b.fecha + (b.horaInicio || '')))
    .slice(0, limite);
}

export function proximaVigilia() {
  const hoy = hoyISO();
  return datos.vigilias.filter(v => v.estado !== 'cancelada' && (v.fechaFin || v.fecha) >= hoy)
    .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio))[0] || null;
}
