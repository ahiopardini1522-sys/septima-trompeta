// Copia los archivos de la app web a la carpeta "www" que usa Android (Capacitor)
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'img', 'fonts']) cpSync(f, 'www/' + f, { recursive: true });
console.log('Archivos web copiados a www/');
