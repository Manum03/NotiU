export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  primary: string;
  primaryDark: string;
  primaryDeep: string;
  background: string;
  surface: string;
  surfaceDark: string;
  text: string;
  textSecondary: string;
  white: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
  muted: string;
  soft: string;
};

export const DEFAULT_BASE_COLOR = '#DB324C';

export const urgencyColors = {
  alta: '#E47D9B',
  media: '#E5A16F',
  baja: '#BDA0D4',
  sinFecha: '#C9B8B1',
  vencida: '#D94A55',
};

export function getUrgencyColors(mode: ThemeMode): typeof urgencyColors {
  if (mode === 'light') {
    return {
      alta: '#B52D43',
      media: '#A66B24',
      baja: '#806080',
      sinFecha: '#765B60',
      vencida: '#800427',
    };
  }

  return urgencyColors;
}

export function normalizeHex(value: string): string {
  const cleaned = value.trim().replace(/^#/, '');

  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((character) => character + character)
      .join('')
      .toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }

  return DEFAULT_BASE_COLOR;
}

function hexToHue(hex: string): number {
  const clean = normalizeHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) return 0;

  let hue = 0;

  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);

  return (hue + 360) % 360;
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, saturation)) / 100;
  const l = Math.max(0, Math.min(100, lightness)) / 100;

  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const section = h / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));

  let r = 0;
  let g = 0;
  let b = 0;

  if (section < 1) [r, g, b] = [chroma, x, 0];
  else if (section < 2) [r, g, b] = [x, chroma, 0];
  else if (section < 3) [r, g, b] = [0, chroma, x];
  else if (section < 4) [r, g, b] = [0, x, chroma];
  else if (section < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  const m = l - chroma / 2;
  const channel = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

export function getThemeColors(
  mode: ThemeMode,
  selectedColor: string,
): ThemeColors {
  const base = normalizeHex(selectedColor);
  const isDefaultColor = base === DEFAULT_BASE_COLOR;

  // Los presets originales se conservan sin modificaciones.
  if (isDefaultColor && mode === 'dark') {
    return {
      primary: '#AA0330',
      primaryDark: '#800427',
      primaryDeep: '#4E021A',
      background: '#10060A',
      surface: '#2B1115',
      surfaceDark: '#260A13',
      text: '#E9DDD3',
      textSecondary: '#9C484F',
      white: '#FFFFFF',
      success: '#4CAF50',
      warning: '#E6A23C',
      danger: '#D94A55',
      border: '#572033',
      muted: '#C9B8B1',
      soft: '#80666C',
    };
  }

  if (isDefaultColor && mode === 'light') {
    return {
      primary: '#DB324C',
      primaryDark: '#260A13',
      primaryDeep: '#800427',
      background: '#F9D1D7',
      surface: '#FCE5E8',
      surfaceDark: '#D8BFBC',
      text: '#260A13',
      textSecondary: '#6B303B',
      white: '#FFFFFF',
      success: '#52745A',
      warning: '#A66B24',
      danger: '#B52D43',
      border: '#AA0330',
      muted: '#765B60',
      soft: '#A78389',
    };
  }

  const hue = hexToHue(base);

  if (mode === 'light') {
    return {
      primary: hslToHex(hue, 48, 43),
      primaryDark: hslToHex(hue, 43, 32),
      primaryDeep: hslToHex(hue, 40, 23),
      background: hslToHex(hue, 38, 97),
      surface: hslToHex(hue, 42, 94),
      surfaceDark: hslToHex(hue, 34, 87),
      text: '#30232B',
      textSecondary: hslToHex(hue, 27, 37),
      white: '#FFFFFF',
      success: '#64806B',
      warning: '#A98550',
      danger: '#A85E6A',
      border: hslToHex(hue, 34, 73),
      muted: '#796B72',
      soft: hslToHex(hue, 22, 63),
    };
  }

  return {
    primary: hslToHex(hue, 46, 53),
    primaryDark: hslToHex(hue, 42, 37),
    primaryDeep: hslToHex(hue, 38, 24),
    background: hslToHex(hue, 28, 5),
    surface: hslToHex(hue, 28, 11),
    surfaceDark: hslToHex(hue, 32, 15),
    text: '#F0E8E7',
    textSecondary: hslToHex(hue, 28, 68),
    white: '#FFFFFF',
    success: '#78917B',
    warning: '#C5A16B',
    danger: '#B9787E',
    border: hslToHex(hue, 32, 29),
    muted: '#C7B9BC',
    soft: hslToHex(hue, 22, 56),
  };
}

