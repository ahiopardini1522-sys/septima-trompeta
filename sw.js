// Service worker: permite abrir la app sin conexión y mostrar notificaciones
const VERSION = 'st-v3.0.0';
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './img/logo.svg', './fonts/Cardo-Regular.woff', './fonts/Cardo-Italic.woff', './fonts/Cardo-Bold.woff', './fonts/DMSans.woff', './img/icon-192.png', './img/icon-512.png',
  './js/app.js', './js/config.js', './js/data.js', './js/ui.js', './js/store.js', './js/tema.js',
  './js/versiculos.js', './js/notificaciones.js',
  './js/views/login.js', './js/views/comun.js', './js/views/inicio.js', './js/views/calendario.js',
  './js/views/vigilias.js', './js/views/ayunos.js', './js/views/asistencia.js', './js/views/cuidado.js', './js/views/culto.js', './js/views/comunidad.js', './js/views/crecimiento.js', './js/views/mas.js', './js/imagen.js', './js/views/oracion.js', './js/views/perfil.js', './js/views/reuniones.js',
  './js/views/avisos.js', './js/views/estudios.js', './js/views/miembros.js', './js/views/admin.js',
  './js/views/notificaciones.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero (para recibir actualizaciones), caché si no hay conexión
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ruta = e.notification.data?.ruta || '#/inicio';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { c.postMessage({ ruta }); return c.focus(); }
    return self.clients.openWindow('./index.html' + ruta);
  }));
});
