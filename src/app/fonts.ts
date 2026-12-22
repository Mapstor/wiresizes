// The look's two typefaces (D-33), one variable file each with every character the pages use (WSZ-049, D-51; built by
// scripts/build-fonts.py, OFL 1.1). next/font preloads both, so most first paints already have them; the fallback faces in
// globals.css take the same room until they arrive, so the lines don't break again and the page doesn't jump.
import localFont from 'next/font/local';

export const archivo = localFont({
  src: '../fonts/archivo.woff2',
  weight: '400 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-archivo',
  adjustFontFallback: false,
});

export const azeretMono = localFont({
  src: '../fonts/azeret-mono.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-azeret',
  adjustFontFallback: false,
});
