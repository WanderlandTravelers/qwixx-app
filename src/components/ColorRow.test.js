import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import Theme from '../Theme';
import ColorRow from './ColorRow';
import App from '../App';
import { makeRow } from '../testUtils/historyFixtures';

const renderRow = (props) => render(
  <ThemeProvider theme={Theme}>
    <ColorRow score={0} onClick={() => {}} {...props} />
  </ThemeProvider>
);

// The inner div of a square carries the line-through class (disabledNumberContent).
// Checked by class name: jsdom does not reliably compute styles from makeStyles
// sheets that are re-created on every render.
const isStruck = (testId) => /disabledNumberContent/.test(screen.getByTestId(testId).firstChild.className);

describe('ColorRow last number strike-through', () => {
  test('red locked by another player with 0 X: the 12 is crossed out', () => {
    const { row } = makeRow([11], true);
    renderRow({ color: 'red', row, dieRemoved: true });
    expect(screen.getByTestId('red-10')).toHaveTextContent('12');
    expect(isStruck('red-10')).toBe(true);
  });

  test('yellow locked by another player with 4 X: the 12 is crossed out', () => {
    const { row } = makeRow([0, 1, 2, 3, 11], true);
    renderRow({ color: 'yellow', row, dieRemoved: true });
    expect(isStruck('yellow-10')).toBe(true);
  });

  test('blue (reversed) locked with 2 X: the 2 is crossed out', () => {
    const { row } = makeRow([0, 1, 11], true);
    renderRow({ color: 'blue', reverse: true, row, dieRemoved: true });
    expect(screen.getByTestId('blue-10')).toHaveTextContent('2');
    expect(isStruck('blue-10')).toBe(true);
  });

  test('die removed but lock not marked: the 12 is still crossed out', () => {
    const marks = new Array(12).fill(false);
    marks[0] = true;
    const disabled = new Array(12).fill(true);
    renderRow({ color: 'red', row: [marks, disabled], dieRemoved: true });
    expect(isStruck('red-10')).toBe(true);
  });

  test('unlocked row waiting for 5 X: the 12 is unavailable but not crossed out', () => {
    const { row } = makeRow([0, 1, 2, 3]);
    renderRow({ color: 'red', row });
    expect(row[1][10]).toBe(true);
    expect(isStruck('red-10')).toBe(false);
  });

  test('unlocked row with 5 X: the 12 is live and not crossed out', () => {
    const { row } = makeRow([0, 1, 2, 3, 4]);
    renderRow({ color: 'red', row });
    expect(isStruck('red-10')).toBe(false);
  });
});

describe('App: locking a row someone else closed', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false, media: query, addListener: jest.fn(), removeListener: jest.fn(),
        addEventListener: jest.fn(), removeEventListener: jest.fn(),
      })),
    });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 390 });
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 844 });
    localStorage.clear();
  });

  test('tapping the red lock with 0 X crosses out the red 12', () => {
    render(<ThemeProvider theme={Theme}><App /></ThemeProvider>);
    expect(isStruck('red-10')).toBe(false);
    fireEvent.click(screen.getByTestId('red-11'));
    expect(screen.getByTestId('red-11')).toBeChecked();
    expect(isStruck('red-10')).toBe(true);
  });

  test('tapping the yellow lock with 4 X crosses out the yellow 12', () => {
    render(<ThemeProvider theme={Theme}><App /></ThemeProvider>);
    [0, 1, 2, 3].forEach((i) => fireEvent.click(screen.getByTestId(`yellow-${i}`)));
    expect(isStruck('yellow-10')).toBe(false);
    fireEvent.click(screen.getByTestId('yellow-11'));
    expect(isStruck('yellow-10')).toBe(true);
  });
});
