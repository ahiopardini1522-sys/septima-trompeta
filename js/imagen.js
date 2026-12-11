// Arma una imagen vertical (1080×1920) con el estilo de la app, para estados de WhatsApp, TikTok o Instagram
import { modal, toast, icono, esc } from './ui.js';

const ANCHO = 1080, ALTO = 1920;

function cargarImagen(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

function envolver(ctx, texto, maxAncho) {
  const lineas = [];
  for (const parrafo of String(texto).split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(/\s+/)) {
      const prueba = linea ? linea + ' ' + palabra : palabra;
      if (ctx.measureText(prueba).width > maxAncho && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
    }
    lineas.push(linea);
  }
  return lineas;
}

// datos: { etiqueta, titulo, cuerpo, pie, cursiva }
export async function crearImagen(datos) {
  await Promise.all(['700 80px Cardo', 'italic 60px Cardo', '500 40px "DM Sans"'].map(f => document.fonts?.load(f).catch(() => { })));
  const c = document.createElement('canvas'); c.width = ANCHO; c.height = ALTO;
  const x = c.getContext('2d');
  // cielo
  const g = x.createLinearGradient(0, 0, 0, ALTO);
  g.addColorStop(0, '#1E3567'); g.addColorStop(.55, '#0B1733'); g.addColorStop(1, '#060E22');
  x.fillStyle = g; x.fillRect(0, 0, ANCHO, ALTO);
  const halo = x.createRadialGradient(ANCHO / 2, 430, 10, ANCHO / 2, 430, 520);
  halo.addColorStop(0, 'rgba(237,217,160,.28)'); halo.addColorStop(1, 'rgba(237,217,160,0)');
  x.fillStyle = halo; x.fillRect(0, 0, ANCHO, ALTO);
  // estrellas (siempre las mismas)
  let s = 7; const azar = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,255,255,${.25 + azar() * .6})`; x.beginPath(); x.arc(azar() * ANCHO, azar() * ALTO, azar() * 2.2 + .4, 0, 7); x.fill(); }
  // logo
  try { const logo = await cargarImagen('img/logo.svg'); x.shadowColor = 'rgba(210,174,85,.5)'; x.shadowBlur = 60; x.drawImage(logo, ANCHO / 2 - 150, 250, 300, 300); x.shadowBlur = 0; } catch { }
  x.textAlign = 'center';
  x.fillStyle = '#EDD9A0'; x.font = '400 44px Cardo';
  x.fillText('L A   S É P T I M A   T R O M P E T A', ANCHO / 2, 640);
  let y = 780;
  if (datos.etiqueta) { x.fillStyle = '#C9D3EA'; x.font = '500 40px "DM Sans", sans-serif'; x.fillText(datos.etiqueta, ANCHO / 2, y); y += 90; }
  if (datos.titulo) {
    x.fillStyle = '#FFFFFF'; x.font = '700 84px Cardo';
    for (const l of envolver(x, datos.titulo, 900).slice(0, 4)) { x.fillText(l, ANCHO / 2, y); y += 98; }
    y += 30;
  }
  if (datos.cuerpo) {
    const tam = datos.cuerpo.length > 260 ? 46 : datos.cuerpo.length > 160 ? 54 : 62;
    x.fillStyle = '#F6F1E2'; x.font = `${datos.cursiva ? 'italic ' : ''}400 ${tam}px Cardo`;
    const max = Math.floor((ALTO - 360 - y) / (tam * 1.45));
    const ls = envolver(x, datos.cuerpo, 880);
    for (const l of ls.slice(0, max)) { x.fillText(l, ANCHO / 2, y); y += tam * 1.45; }
    if (ls.length > max) { x.fillText('…', ANCHO / 2, y); y += tam * 1.45; }
  }
  if (datos.pie) {
    y += 30; x.fillStyle = '#EDD9A0'; x.font = '600 44px "DM Sans", sans-serif';
    const w = x.measureText(datos.pie).width;
    x.fillText(datos.pie, ANCHO / 2, y);
    x.strokeStyle = 'rgba(237,217,160,.6)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(ANCHO / 2 - w / 2 - 80, y - 14); x.lineTo(ANCHO / 2 - w / 2 - 24, y - 14); x.moveTo(ANCHO / 2 + w / 2 + 24, y - 14); x.lineTo(ANCHO / 2 + w / 2 + 80, y - 14); x.stroke();
  }
  x.fillStyle = 'rgba(201,211,234,.85)'; x.font = 'italic 400 46px Cardo';
  x.fillText('Unidos en la fe, firmes en Cristo', ANCHO / 2, ALTO - 150);
  return c.toDataURL('image/png');
}

export async function compartirImagen(datos) {
  let url;
  try { url = await crearImagen(datos); } catch (e) { toast('No se pudo crear la imagen', 'error'); return; }
  const m = modal({
    titulo: 'Imagen para compartir',
    cuerpo: `<img src="${url}" alt="Vista previa" style="width:100%;max-width:300px;display:block;margin:0 auto 14px;border-radius:16px;box-shadow:var(--sombra)">
      <button class="btn oro bloque" data-x="compartir">${icono('compartir')} Compartir imagen</button>
      <button class="btn sec bloque mt" data-x="guardar">Guardar en el teléfono</button>
      <p class="texto-2 centro" style="font-size:.8rem;margin-top:10px">Ideal para estados de WhatsApp, TikTok o Instagram.</p>`
  });
  const base64 = url.split(',')[1];
  const nombre = 'septima-trompeta-' + Date.now() + '.png';
  const P = window.Capacitor?.Plugins;
  const nativo = !!window.Capacitor?.isNativePlatform?.() && P?.Filesystem && P?.Share;
  m.el.querySelector('[data-x="compartir"]').onclick = async () => {
    try {
      if (nativo) {
        const r = await P.Filesystem.writeFile({ path: nombre, data: base64, directory: 'CACHE' });
        await P.Share.share({ title: 'La Séptima Trompeta', files: [r.uri] });
        return;
      }
      const blob = await (await fetch(url)).blob();
      const archivo = new File([blob], nombre, { type: 'image/png' });
      if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo] }); return; }
      descargar(url, nombre); toast('Imagen descargada: compartila desde tu galería');
    } catch (e) { if (e?.name !== 'AbortError' && !/cancel/i.test(e?.message || '')) toast('No se pudo compartir la imagen', 'error'); }
  };
  m.el.querySelector('[data-x="guardar"]').onclick = async () => {
    try {
      if (nativo) {
        await P.Filesystem.writeFile({ path: 'Pictures/' + nombre, data: base64, directory: 'EXTERNAL_STORAGE', recursive: true }).catch(async () => {
          await P.Filesystem.writeFile({ path: nombre, data: base64, directory: 'DOCUMENTS', recursive: true });
        });
        toast('Imagen guardada en el teléfono');
      } else { descargar(url, nombre); toast('Imagen descargada'); }
    } catch { toast('No se pudo guardar. Probá con «Compartir imagen».', 'error'); }
  };
}

function descargar(url, nombre) { const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); }
