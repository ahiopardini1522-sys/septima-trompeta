// Modo claro / oscuro / automático (se guarda en el teléfono y en el perfil)
const media = window.matchMedia('(prefers-color-scheme: dark)');
export function temaGuardado() { return localStorage.getItem('st_tema') || 'auto'; }
export function aplicarTema(pref = temaGuardado()) {
  localStorage.setItem('st_tema', pref);
  const oscuro = pref === 'oscuro' || (pref === 'auto' && media.matches);
  document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = oscuro ? '#050D1C' : '#0A1A33';
  try {
    const SB = window.Capacitor?.Plugins?.StatusBar;
    SB?.setBackgroundColor?.({ color: oscuro ? '#050D1C' : '#0A1A33' });
    SB?.setStyle?.({ style: 'DARK' });
  } catch { }
}
media.addEventListener?.('change', () => { if (temaGuardado() === 'auto') aplicarTema('auto'); });
