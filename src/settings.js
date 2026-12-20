// src/settings.js
import { ROW_COLORS, normalizeHex } from './colors';

const STORAGE_KEY = 'QwixxSettings';

/**
 * @typedef {Object} RowColors
 * @property {string|null} red    Custom hex ('#rrggbb') or null for the default.
 * @property {string|null} yellow
 * @property {string|null} green
 * @property {string|null} blue
 */

/**
 * @typedef {Object} QwixxSettings
 * @property {boolean} is67RuleEnabled - Whether the "6-7" rule is enabled.
 * @property {RowColors} rowColors - Custom row colors (null = default color).
 */

export const defaultRowColors = Object.freeze({
  red: null,
  yellow: null,
  green: null,
  blue: null,
});

/**
 * @type {QwixxSettings}
 */
export const defaultSettings = {
  is67RuleEnabled: true,
  rowColors: { ...defaultRowColors },
};

/**
 * Cleans up stored row colors: unknown keys dropped, invalid values reset to null,
 * valid values normalized to '#rrggbb'.
 * @returns {RowColors}
 */
export const sanitizeRowColors = (rowColors) => {
  const clean = { ...defaultRowColors };
  if (rowColors && typeof rowColors === 'object') {
    ROW_COLORS.forEach((color) => {
      clean[color] = normalizeHex(rowColors[color]);
    });
  }
  return clean;
};

/**
 * Loads settings from localStorage. If no settings are found, it returns the default settings.
 * @returns {QwixxSettings} The loaded settings.
 */
export const loadSettings = () => {
  try {
    const serializedSettings = localStorage.getItem(STORAGE_KEY);
    if (serializedSettings === null) {
      return { ...defaultSettings, rowColors: { ...defaultRowColors } };
    }
    const parsed = JSON.parse(serializedSettings) || {};
    return {
      ...defaultSettings,
      ...parsed,
      rowColors: sanitizeRowColors(parsed.rowColors),
    };
  } catch (error) {
    console.error("Failed to load settings from localStorage", error);
    return { ...defaultSettings, rowColors: { ...defaultRowColors } };
  }
};

/**
 * Saves settings to localStorage.
 * @param {QwixxSettings} settings - The settings to save.
 */
export const saveSettings = (settings) => {
  try {
    const serializedSettings = JSON.stringify(settings);
    localStorage.setItem(STORAGE_KEY, serializedSettings);
  } catch (error) {
    console.error("Failed to save settings to localStorage", error);
  }
};
