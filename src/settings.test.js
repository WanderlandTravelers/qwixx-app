import { loadSettings, saveSettings, defaultSettings, sanitizeRowColors } from './settings';

describe('settings persistence', () => {
  beforeEach(() => localStorage.clear());

  test('returns defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(defaultSettings);
    expect(loadSettings().rowColors).toEqual({ red: null, yellow: null, green: null, blue: null });
  });

  test('round-trips custom row colors', () => {
    const settings = {
      ...defaultSettings,
      rowColors: { red: '#123456', yellow: null, green: '#00ff00', blue: null },
    };
    saveSettings(settings);
    expect(loadSettings()).toEqual(settings);
  });

  test('older settings without rowColors still load', () => {
    localStorage.setItem('QwixxSettings', JSON.stringify({ is67RuleEnabled: false }));
    const loaded = loadSettings();
    expect(loaded.is67RuleEnabled).toBe(false);
    expect(loaded.rowColors).toEqual({ red: null, yellow: null, green: null, blue: null });
  });

  test('invalid stored colors are dropped and valid ones normalized', () => {
    localStorage.setItem('QwixxSettings', JSON.stringify({
      rowColors: { red: 'garbage', yellow: 'ABC', purple: '#ffffff' },
    }));
    expect(loadSettings().rowColors).toEqual({ red: null, yellow: '#aabbcc', green: null, blue: null });
  });

  test('corrupt JSON falls back to defaults', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('QwixxSettings', '{not json');
    expect(loadSettings()).toEqual(defaultSettings);
    console.error.mockRestore();
  });

  test('sanitizeRowColors handles non-objects', () => {
    expect(sanitizeRowColors(null)).toEqual({ red: null, yellow: null, green: null, blue: null });
  });
});
