// ==========================================================
//  Notificaciones
//  - Avisos nuevos, reuniones nuevas, cambios de actividades,
//    confirmaciones: se detectan en tiempo real al sincronizar.
//  - Recordatorios (vigilias, reuniones, mis turnos): se programan
//    en el teléfono y suenan aunque la app esté cerrada (APK).
// ==========================================================
import { datos, sesion, uid, alCambiar, listo, esLider, puede } from './store.js';
import { fechaHora, parseDT, fmtFecha, fmtDT, hoyISO } from './ui.js';

const esNativo = () => !!window.Capacitor?.isNativePlatform?.();
const LN = () => window.Capacitor?.Plugins?.LocalNotifications || null;
const KHIST = 'st_notif_historial';
const KPREF = 'st_notif_prefs';
const kVisto = () => 'st_notif_visto_' + (uid() || 'x');

export const PREF_DEF = { activadas: true, avisos: true, actividades: true, recordatorios: true, minutos: 60, eventos: 'todos' };
export function preferencias() {
  try { return { ...PREF_DEF, ...(JSON.parse(localStorage.getItem(KPREF)) || {}) }; } catch { return { ...PREF_DEF }; }
}
export function guardarPreferencias(p) {
  localStorage.setItem(KPREF, JSON.stringify({ ...preferencias(), ...p }));
  programarRecordatorios();
}

// ---------- Historial dentro de la app ----------
const oyentesHist = new Set();
export function historial() { try { return JSON.parse(localStorage.getItem(KHIST)) || []; } catch { return []; } }
export function noLeidas() { return historial().filter(n => !n.leida).length; }
export function marcarLeidas() {
  localStorage.setItem(KHIST, JSON.stringify(historial().map(n => ({ ...n, leida: true }))));
  oyentesHist.forEach(f => f());
}
export function limpiarHistorial() { localStorage.setItem(KHIST, '[]'); oyentesHist.forEach(f => f()); }
export function alCambiarHistorial(f) { oyentesHist.add(f); return () => oyentesHist.delete(f); }
function agregarHistorial(n) {
  const h = [{ ...n, ts: Date.now(), leida: false }, ...historial()].slice(0, 60);
  localStorage.setItem(KHIST, JSON.stringify(h));
  oyentesHist.forEach(f => f());
}

// ---------- Permisos ----------
export async function estadoPermiso() {
  if (esNativo() && LN()) {
    try { const r = await LN().checkPermissions(); return r.display === 'granted' ? 'granted' : (r.display === 'denied' ? 'denied' : 'default'); } catch { return 'default'; }
  }
  if (!('Notification' in window)) return 'no-soportado';
  return Notification.permission;
}
export async function pedirPermiso() {
  if (esNativo() && LN()) {
    const r = await LN().requestPermissions();
    if (r.display === 'granted') await crearCanal();
    return r.display === 'granted' ? 'granted' : 'denied';
  }
  if (!('Notification' in window)) return 'no-soportado';
  return await Notification.requestPermission();
}
async function crearCanal() {
  try { await LN()?.createChannel({ id: 'septima', name: 'La Séptima Trompeta', description: 'Avisos, actividades y recordatorios', importance: 4, visibility: 1, vibration: true }); } catch { }
}

const idNumerico = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000; };

// Muestra una notificación ahora (y la guarda en el historial)
export async function notificar(titulo, cuerpo, { ruta = '#/notificaciones', guardar = true } = {}) {
  if (guardar) agregarHistorial({ titulo, cuerpo, ruta });
  const pref = preferencias();
  if (!pref.activadas) return;
  try {
    if (esNativo() && LN()) {
      await LN().schedule({ notifications: [{ id: idNumerico(titulo + cuerpo + Date.now()), title: titulo, body: cuerpo, channelId: 'septima', extra: { ruta }, schedule: { at: new Date(Date.now() + 300), allowWhileIdle: true } }] });
      return;
    }
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.getRegistration?.();
    const op = { body: cuerpo, icon: 'img/icon-192.png', badge: 'img/icon-192.png', data: { ruta }, tag: titulo };
    if (reg) await reg.showNotification(titulo, op); else new Notification(titulo, op);
  } catch (e) { console.warn('notificación', e); }
}

// ---------- Detección de novedades ----------
let cancelar = [];
let marcas = {};
function leerMarcas() {
  try { marcas = JSON.parse(localStorage.getItem(kVisto())) || null; } catch { marcas = null; }
  if (!marcas) { const ahora = Date.now(); marcas = { avisos: ahora, eventos: ahora, vigilias: ahora, inscripciones: ahora, ayunos: ahora, solicitudes: ahora, servicios: ahora }; guardarMarcas(); }
}
const guardarMarcas = () => localStorage.setItem(kVisto(), JSON.stringify(marcas));

function revisar(clave) {
  if (!listo(clave)) return;
  const pref = preferencias();
  const desde = marcas[clave] || Date.now();
  let max = desde;
  const yo = uid();
  const lista = datos[clave] || [];
  for (const x of lista) {
    const c = x.creado || 0, a = x.actualizado || 0;
    max = Math.max(max, c, a);
    if (clave !== 'solicitudes' && clave !== 'servicios' && (x.autorId === yo || x.creadoPor === yo || x.uid === yo || x.registradoPor === yo)) continue;
    if (clave === 'avisos' && c > desde && pref.avisos) {
      notificar((x.importante ? '📣 Aviso importante: ' : 'Nuevo aviso: ') + x.titulo, (x.cuerpo || '').slice(0, 140), { ruta: '#/avisos' });
    }
    if (clave === 'eventos' && pref.actividades) {
      if (c > desde) notificar('Nueva actividad: ' + x.titulo, `${fmtFecha(x.fecha)} · ${x.horaInicio || ''} h · ${x.lugar || ''}`, { ruta: '#/reuniones/' + x.id });
      else if (a > desde && a > c) notificar((x.estado === 'cancelado' ? 'Actividad cancelada: ' : 'Cambio en: ') + x.titulo, `${fmtFecha(x.fecha)} · ${x.horaInicio || ''} h · ${x.lugar || ''}`, { ruta: '#/reuniones/' + x.id });
    }
    if (clave === 'vigilias' && pref.actividades) {
      if (c > desde) notificar('Nueva vigilia: ' + x.titulo, `${fmtFecha(x.fecha)} desde las ${x.horaInicio} h. ¡Anotate en un turno!`, { ruta: '#/vigilias/' + x.id });
      else if (a > desde && a > c) notificar((x.estado === 'cancelada' ? 'Vigilia cancelada: ' : 'Cambio en la vigilia: ') + x.titulo, `${fmtFecha(x.fecha)} · ${x.horaInicio} h`, { ruta: '#/vigilias/' + x.id });
    }
    if (clave === 'solicitudes') {
      if (c > desde && x.uid !== yo && puede('oracion')) notificar('Pedido de visita o cita', `${x.nombre} pidió: ${x.tipo === 'visita' ? 'una visita' : 'hablar con un pastor'}`, { ruta: '#/citas' });
      if (x.uid === yo && a > desde && a > c && x.estado !== 'pendiente') notificar('Respuesta del pastor', x.respuesta || (x.estado === 'agendada' ? 'Tu pedido fue agendado.' : 'Tu pedido fue atendido.'), { ruta: '#/citas' });
    }
    if (clave === 'servicios' && c > desde && x.uid === yo) notificar('Te asignaron un servicio', `${x.rol} en «${x.eventoTitulo}», ${fmtFecha(x.fecha, { corto: true })} a las ${x.hora} h. Confirmá si podés.`, { ruta: '#/servicios' });
    if (clave === 'ayunos' && pref.actividades) {
      if (c > desde) notificar('Nuevo ayuno: ' + x.titulo, `Desde el ${fmtFecha(x.fechaInicio)} a las ${x.horaInicio} h. ¿Te unís?`, { ruta: '#/ayunos/' + x.id });
      else if (a > desde && a > c) notificar((x.estado === 'cancelado' ? 'Ayuno cancelado: ' : 'Cambio en el ayuno: ') + x.titulo, `${fmtFecha(x.fechaInicio)} · ${x.horaInicio} h`, { ruta: '#/ayunos/' + x.id });
    }
    if (clave === 'inscripciones' && c > desde && esLider()) {
      const v = datos.vigilias.find(v => v.id === x.vigiliaId);
      if (v && (v.responsableId === yo || v.creadoPor === yo)) notificar('Nueva inscripción en la vigilia', `${x.nombre} se anotó en un turno de «${v.titulo}».`, { ruta: '#/vigilias/' + v.id });
    }
  }
  if (max !== desde) { marcas[clave] = max; guardarMarcas(); }
}

export function iniciarNotificaciones() {
  detenerNotificaciones();
  leerMarcas();
  ['ayunos', 'solicitudes', 'servicios'].forEach(k => { if (marcas[k] == null) { marcas[k] = Date.now(); guardarMarcas(); } });
  ['avisos', 'eventos', 'vigilias', 'inscripciones', 'ayunos', 'solicitudes', 'servicios'].forEach(k => cancelar.push(alCambiar(k, () => revisar(k))));
  let t = null;
  cancelar.push(alCambiar(['eventos', 'vigilias', 'turnos', 'inscripciones', 'asistencias', 'ayunos', 'ayunantes', 'cadena', 'servicios'], () => {
    clearTimeout(t); t = setTimeout(programarRecordatorios, 1500);
  }));
  if (esNativo() && LN()) {
    crearCanal();
    // En el APK pedimos permiso de notificaciones la primera vez
    if (!localStorage.getItem('st_permiso_pedido')) {
      localStorage.setItem('st_permiso_pedido', '1');
      setTimeout(() => pedirPermiso().then(programarRecordatorios).catch(() => { }), 1500);
    }
    LN().addListener?.('localNotificationActionPerformed', (e) => {
      const r = e?.notification?.extra?.ruta; if (r) location.hash = r;
    });
  }
}
export function detenerNotificaciones() { cancelar.forEach(c => c()); cancelar = []; temporizadores.forEach(clearTimeout); temporizadores = []; }

// ---------- Recordatorios programados ----------
let temporizadores = [];
export function recordatoriosPendientes() {
  const pref = preferencias();
  if (!pref.activadas || !pref.recordatorios) return [];
  const ahora = Date.now();
  const limite = ahora + 30 * 86400000;
  const min = (pref.minutos || 60) * 60000;
  const yo = uid();
  const out = [];
  const add = (clave, titulo, cuerpo, inicio, ruta) => {
    const at = inicio.getTime() - min;
    if (at > ahora && at < limite) out.push({ id: idNumerico(clave), titulo, cuerpo, at: new Date(at), ruta });
  };
  const misAsist = new Set(datos.asistencias.filter(a => a.uid === yo && a.estado === 'si').map(a => a.eventoId));
  for (const e of datos.eventos) {
    if (e.estado === 'cancelado' || e.fecha < hoyISO()) continue;
    if (pref.eventos === 'confirmados' && !misAsist.has(e.id)) continue;
    add('ev' + e.id + e.fecha + e.horaInicio, 'Recordatorio: ' + e.titulo, `Hoy a las ${e.horaInicio} h · ${e.lugar || ''}`, fechaHora(e.fecha, e.horaInicio), '#/reuniones/' + e.id);
  }
  for (const v of datos.vigilias) {
    if (v.estado === 'cancelada' || (v.fechaFin || v.fecha) < hoyISO()) continue;
    add('vg' + v.id + v.fecha + v.horaInicio, 'Vigilia: ' + v.titulo, `Comienza a las ${v.horaInicio} h · ${v.lugar || ''}`, fechaHora(v.fecha, v.horaInicio), '#/vigilias/' + v.id);
  }
  const misTurnos = new Set(datos.inscripciones.filter(i => i.uid === yo).map(i => i.turnoId));
  for (const t of datos.turnos) {
    if (!misTurnos.has(t.id) || t.estado === 'cancelado') continue;
    const v = datos.vigilias.find(v => v.id === t.vigiliaId);
    if (!v || v.estado === 'cancelada') continue;
    add('tn' + t.id + t.inicio, 'Tu turno de oración', `${v.titulo}: de ${fmtDT(t.inicio)} a ${fmtDT(t.fin)} h`, parseDT(t.inicio), '#/vigilias/' + v.id);
  }
  // Mis servicios en el culto
  for (const s of datos.servicios) {
    if (s.uid !== yo || s.estado === 'cambio' || s.fecha < hoyISO()) continue;
    add('sv' + s.id + s.fecha + s.hora, 'Hoy servís: ' + s.rol, `${s.eventoTitulo} a las ${s.hora} h`, fechaHora(s.fecha, s.hora), '#/servicios');
  }
  // Mi hora en la cadena de oración (próximas 4 semanas)
  for (const c of datos.cadena.filter(c => c.uid === yo)) {
    for (let k = 0; k < 28; k++) {
      const d = new Date(); d.setDate(d.getDate() + k);
      if (d.getDay() !== c.dia) continue;
      d.setHours(c.hora, 0, 0, 0);
      const t = new Date(d.getTime() + min - 10 * 60000); // 10 min antes
      add('cd' + c.id + d.toISOString().slice(0, 10), 'Tu hora de oración', `A las ${String(c.hora).padStart(2, '0')}:00 te toca orar por la iglesia. «Orad sin cesar.»`, t, '#/cadena');
    }
  }
  // Ayunos a los que me uní: aviso al comenzar y al terminar
  const misAyunos = new Set(datos.ayunantes.filter(x => x.uid === yo).map(x => x.ayunoId));
  for (const a of datos.ayunos) {
    if (!misAyunos.has(a.id) || a.estado === 'cancelado') continue;
    add('ay-ini' + a.id + a.fechaInicio + a.horaInicio, 'Comienza el ayuno: ' + a.titulo, `Desde las ${a.horaInicio} h. Que el Señor te fortalezca.`, fechaHora(a.fechaInicio, a.horaInicio), '#/ayunos/' + a.id);
    const fin = fechaHora(a.fechaFin, a.horaFin); const at = fin.getTime() + min; // se avisa justo al terminar
    if (at - min > ahora) add('ay-fin' + a.id + a.fechaFin + a.horaFin, 'Termina el ayuno: ' + a.titulo, `A las ${a.horaFin} h. ¡Gloria a Dios por tu entrega!`, new Date(at), '#/ayunos/' + a.id);
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 60);
}

export async function programarRecordatorios() {
  if (!sesion.perfil) return;
  const lista = recordatoriosPendientes();
  if (esNativo() && LN()) {
    try {
      const p = await LN().getPending();
      const viejas = (p.notifications || []).filter(n => n.extra?.recordatorio);
      if (viejas.length) await LN().cancel({ notifications: viejas.map(n => ({ id: n.id })) });
      if (lista.length && (await estadoPermiso()) === 'granted') {
        await LN().schedule({ notifications: lista.map(r => ({ id: r.id, title: r.titulo, body: r.cuerpo, channelId: 'septima', schedule: { at: r.at, allowWhileIdle: true }, extra: { ruta: r.ruta, recordatorio: true } })) });
      }
    } catch (e) { console.warn('recordatorios', e); }
    return;
  }
  // Web: sólo mientras la app está abierta (próximas 24 h)
  temporizadores.forEach(clearTimeout); temporizadores = [];
  for (const r of lista) {
    const falta = r.at.getTime() - Date.now();
    if (falta < 86400000) temporizadores.push(setTimeout(() => notificar(r.titulo, r.cuerpo, { ruta: r.ruta }), falta));
  }
}
