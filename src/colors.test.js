import {
  normalizeHex,
  isValidHex,
  mixWithWhite,
  contrastRatio,
  readableTextOn,
  rowPalette,
  buildTheme,
  DEFAULT_ROW_COLORS,
  DEFAULT_LIGHT_COLORS,
} from './colors';

describe('normalizeHex', () => {
  test.each([
    ['#ff0000', '#ff0000'],
    ['ff0000', '#ff0000'],
    ['#FF00AA', '#ff00aa'],
    ['F0a', '#ff00aa'],
    ['#abc', '#aabbcc'],
    ['  #123456  ', '#123456'],
  ])('accepts %p as %p', (input, expected) => {
    expect(normalizeHex(input)).toBe(expected);
    expect(isValidHex(input)).toBe(true);
  });

  test.each([
    [''], ['#'], ['#12'], ['#1234'], ['#12345'], ['#1234567'], ['#ggg'], ['red'],
    ['##abc'], ['rgb(1,2,3)'], [null], [undefined], [123],
  ])('rejects %p', (input) => {
    expect(normalizeHex(input)).toBeNull();
    expect(isValidHex(input)).toBe(false);
  });
});

describe('color helpers', () => {
  test('mixWithWhite', () => {
    expect(mixWithWhite('#000000', 0)).toBe('#000000');
    expect(mixWithWhite('#000000', 1)).toBe('#ffffff');
    expect(mixWithWhite('#000000', 0.5)).toBe('#808080');
  });

  test('contrastRatio', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });

  test('readableTextOn darkens a very light color', () => {
    const light = mixWithWhite('#ffff00', 0.85);
    const text = readableTextOn('#ffff00', light);
    expect(contrastRatio(text, light)).toBeGreaterThanOrEqual(3);
  });

  test('readableTextOn keeps a dark color as is', () => {
    expect(readableTextOn('#123456', '#ffffff')).toBe('#123456');
  });
});

describe('rowPalette / buildTheme', () => {
  test('defaults match the classic theme', () => {
    expect(rowPalette('red', null)).toMatchObject({
      main: DEFAULT_ROW_COLORS.red,
      light: DEFAULT_LIGHT_COLORS.red,
    });
  });

  test('invalid custom value falls back to the default', () => {
    expect(rowPalette('blue', 'nope').main).toBe(DEFAULT_ROW_COLORS.blue);
  });

  test('custom color derives a light shade', () => {
    const p = rowPalette('green', '#00f');
    expect(p.main).toBe('#0000ff');
    expect(p.light).toBe(mixWithWhite('#0000ff', 0.85));
  });

  test('buildTheme overrides only the custom rows', () => {
    const theme = buildTheme({ red: '#123456', yellow: null });
    expect(theme.palette.red.main).toBe('#123456');
    expect(theme.palette.yellow.main).toBe(DEFAULT_ROW_COLORS.yellow);
    expect(theme.palette.green.light).toBe(DEFAULT_LIGHT_COLORS.green);
    expect(theme.palette.grey.dark).toBeDefined();
    expect(theme.typography.fontSize).toBe(28);
  });

  test('buildTheme tolerates null', () => {
    expect(buildTheme(null).palette.blue.main).toBe(DEFAULT_ROW_COLORS.blue);
  });
});
