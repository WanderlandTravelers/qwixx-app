// src/colors.js
import { createTheme, adaptV4Theme } from '@mui/material/styles';
import { blue, green, grey, red, yellow } from '@mui/material/colors';

export const ROW_COLORS = ['red', 'yellow', 'green', 'blue'];

export const ROW_COLOR_LABELS = {
  red: 'Red',
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
};

/** Default "main" shade of each row (the classic Qwixx colors). */
export const DEFAULT_ROW_COLORS = {
  red: red[700],
  yellow: yellow[700],
  green: green[700],
  blue: blue[700],
};

/** Default "light" shade of each row (background of the number squares). */
export const DEFAULT_LIGHT_COLORS = {
  red: red[100],
  yellow: yellow[100],
  green: green[100],
  blue: blue[100],
};

/**
 * Normalizes a user-entered hex color.
 * Accepts #RGB or #RRGGBB, with or without the leading #, any case,
 * surrounding whitespace ignored.
 * @param {*} input
 * @returns {string|null} '#rrggbb' (lowercase) or null when invalid.
 */
export const normalizeHex = (input) => {
  if (typeof input !== 'string') return null;
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return `#${hex.toLowerCase()}`;
};

export const isValidHex = (input) => normalizeHex(input) !== null;

const toRgb = (hex) => {
  const h = normalizeHex(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

const toHex = (rgb) => `#${rgb
  .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
  .join('')}`;

/** Mixes a color toward white (amount 0..1). */
export const mixWithWhite = (hex, amount) =>
  toHex(toRgb(hex).map((v) => v + (255 - v) * amount));

/** Mixes a color toward black (amount 0..1). */
export const mixWithBlack = (hex, amount) =>
  toHex(toRgb(hex).map((v) => v * (1 - amount)));

/** WCAG relative luminance. */
export const luminance = (hex) => {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two colors (1..21). */
export const contrastRatio = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/**
 * Returns a text color for numbers drawn on `light`: the row's main color
 * when it is readable, otherwise the main color darkened until it is.
 */
export const readableTextOn = (main, light, minRatio = 3) => {
  let text = normalizeHex(main);
  for (let step = 1; step <= 10 && contrastRatio(text, light) < minRatio; step += 1) {
    text = mixWithBlack(main, step / 10);
  }
  return text;
};

/**
 * Resolves the palette entry for one row.
 * @param {string} color one of ROW_COLORS
 * @param {string|null|undefined} custom custom main color (any accepted hex form)
 */
export const rowPalette = (color, custom) => {
  const customMain = normalizeHex(custom);
  const main = customMain || DEFAULT_ROW_COLORS[color];
  const light = customMain ? mixWithWhite(customMain, 0.85) : DEFAULT_LIGHT_COLORS[color];
  return { main, light, text: readableTextOn(main, light) };
};

/**
 * Builds the app theme, optionally with custom row colors.
 * @param {Object<string, string|null>} [rowColors]
 */
export const buildTheme = (rowColors = {}, baseFontSize = 28) => {
  const colors = rowColors || {};
  const palette = {
    grey: {
      light: grey[200],
      main: grey[500],
      dark: grey[700],
      darker: grey[900],
    },
  };
  ROW_COLORS.forEach((color) => {
    palette[color] = rowPalette(color, colors[color]);
  });

  return createTheme(adaptV4Theme({
    typography: {
      fontSize: baseFontSize,
    },
    palette,
  }));
};

/** Base font size for dialogs (the board uses 28, which is far too large for modals). */
export const DIALOG_FONT_SIZE = 14;

/**
 * Theme for dialogs: same colors as the board, normal-sized text and buttons.
 * @param {Object<string, string|null>} [rowColors]
 */
export const buildDialogTheme = (rowColors = {}) => buildTheme(rowColors, DIALOG_FONT_SIZE);
