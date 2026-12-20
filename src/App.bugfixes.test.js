import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';
import { ThemeProvider } from '@mui/material/styles';
import Theme from './Theme';

const renderApp = () => render(<ThemeProvider theme={Theme}><App /></ThemeProvider>);

const mockMatchMedia = () => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })),
  });
};

const tap = (id) => fireEvent.click(screen.getByTestId(id));
const checked = (id) => screen.getByTestId(id).getAttribute('aria-checked') === 'true';
const undo = () => tap('undo');
const undoLabel = () => screen.getByTestId('undo').textContent;

let now;
beforeEach(() => {
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 390 });
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 844 });
  mockMatchMedia();
  localStorage.clear();
  // Far-apart clicks by default so the 6-7 rule only fires when a test wants it.
  now = 1000000;
  jest.spyOn(Date, 'now').mockImplementation(() => { now += 5000; return now; });
  window.HTMLMediaElement.prototype.play = jest.fn(() => Promise.resolve());
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('#1 older browsers without ES2023 array methods', () => {
  const saved = {};
  const methods = ['toReversed', 'toSorted', 'toSpliced', 'with', 'findLast', 'findLastIndex', 'at'];
  beforeEach(() => {
    methods.forEach((m) => {
      saved[m] = Array.prototype[m];
      delete Array.prototype[m];
    });
  });
  afterEach(() => {
    methods.forEach((m) => {
      if (saved[m]) {
        // eslint-disable-next-line no-extend-native
        Object.defineProperty(Array.prototype, m, { value: saved[m], writable: true, configurable: true });
      }
    });
  });

  test('marking squares and locking rows works and shows the undo label', () => {
    renderApp();
    tap('green-0'); // green 12
    expect(undoLabel()).toBe('12');
    tap('blue-3'); // blue 9
    expect(undoLabel()).toBe('9');
    tap('red-11');
    tap('yellow-11');
    expect(screen.getByText('Game Over')).toBeInTheDocument();
  });
});

describe('#2 game survives the app being killed', () => {
  test('state is saved as you play and kept on reload, without dialogs', () => {
    const first = renderApp();
    tap('red-0');
    tap('strike-0');
    fireEvent.click(screen.getByTestId('SettingsIcon'));
    // simulate the app being killed: no pagehide, just unmount
    first.unmount();

    renderApp();
    expect(checked('red-0')).toBe(true);
    expect(checked('strike-0')).toBe(true);
    expect(screen.queryByText('Save')).not.toBeInTheDocument();
    // saved state is not deleted on load: a second relaunch still has it
    expect(localStorage.getItem('QwixxState')).not.toBeNull();
  });

  test('state is saved when the page is hidden', () => {
    renderApp();
    tap('blue-2');
    localStorage.removeItem('QwixxState');
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    delete document.visibilityState;
    const saved = JSON.parse(localStorage.getItem('QwixxState'));
    expect(saved.blue[0][2]).toBe(true);
    ['endGameDialogOpen', 'resetDialogOpen', 'historyDialogOpen', 'settingsDialogOpen', 'viewedGame', 'showMeme', 'settings']
      .forEach((k) => expect(saved).not.toHaveProperty(k));
  });

  test('reset clears the saved game', () => {
    const first = renderApp();
    tap('red-0');
    expect(JSON.parse(localStorage.getItem('QwixxState') || 'null')).not.toBeNull();
    fireEvent.click(first.container.querySelector('.fa-arrow-rotate-right'));
    fireEvent.click(screen.getByText('Yes!'));
    first.unmount();
    renderApp();
    expect(checked('red-0')).toBe(false);
  });
});

describe('#3 undo after the 6-7 rule', () => {
  test('undo removes the auto-marked 8, then the 7, then the 6', () => {
    renderApp();
    Date.now.mockImplementation(() => { now += 500; return now; });
    tap('red-4'); // 6
    tap('red-5'); // 7 -> auto 8
    expect(checked('red-6')).toBe(true);
    expect(undoLabel()).toBe('8');
    undo();
    expect(checked('red-6')).toBe(false);
    expect(checked('red-5')).toBe(true);
    undo();
    expect(checked('red-5')).toBe(false);
    undo();
    expect(checked('red-4')).toBe(false);
    expect(screen.getByTestId('red-score')).toHaveTextContent('0');
  });
});

test('#3 undo also works on green, where the auto 8 sits left of the 7', () => {
  renderApp();
  Date.now.mockImplementation(() => { now += 500; return now; });
  tap('green-5'); // 7
  tap('green-6'); // 6 -> auto 8 (index 4)
  expect(checked('green-4')).toBe(true);
  undo();
  expect(checked('green-4')).toBe(false);
  undo();
  undo();
  expect(checked('green-5')).toBe(false);
  expect(checked('green-6')).toBe(false);
});

describe('#4 undo after un-marking a square', () => {
  test('a deliberately removed mark is not re-added by undo', () => {
    renderApp();
    tap('red-0'); // 2
    tap('yellow-0'); // yellow 2
    tap('red-0'); // un-mark red 2 (not the latest move)
    expect(checked('red-0')).toBe(false);
    expect(undoLabel()).toBe('2'); // yellow 2 is the latest move
    undo();
    expect(checked('yellow-0')).toBe(false);
    expect(checked('red-0')).toBe(false);
    expect(screen.getByTestId('undo').className).toMatch(/movesEmpty/);
  });
});

describe('#6 marking the last number locks the row', () => {
  test('red 12 auto-marks the lock, removes the die and undo restores both', () => {
    renderApp();
    [0, 1, 2, 3, 4].forEach((i) => tap(`red-${i}`));
    tap('red-10'); // 12
    expect(checked('red-10')).toBe(true);
    expect(checked('red-11')).toBe(true);
    expect(screen.getByTestId('red-score')).toHaveTextContent('28'); // 5 + 12 + lock
    undo();
    expect(checked('red-10')).toBe(false);
    expect(checked('red-11')).toBe(false);
    expect(screen.getByTestId('red-score')).toHaveTextContent('15');
    // the die is back: the row is live again
    tap('red-5');
    expect(checked('red-5')).toBe(true);
  });

  test('tapping the marked 12 un-marks it and the auto lock', () => {
    renderApp();
    [0, 1, 2, 3, 4].forEach((i) => tap(`blue-${i}`));
    tap('blue-10'); // blue 2
    expect(checked('blue-11')).toBe(true);
    tap('blue-10');
    expect(checked('blue-10')).toBe(false);
    expect(checked('blue-11')).toBe(false);
  });

  test('the last number cannot be marked with fewer than 5 X', () => {
    renderApp();
    [0, 1, 2, 3].forEach((i) => tap(`red-${i}`));
    tap('red-10');
    expect(checked('red-10')).toBe(false);
    expect(checked('red-11')).toBe(false);
  });

  test('two auto locks end the game', () => {
    renderApp();
    [0, 1, 2, 3, 4].forEach((i) => tap(`red-${i}`));
    tap('red-10');
    expect(screen.queryByText('Game Over')).not.toBeInTheDocument();
    [0, 1, 2, 3, 4].forEach((i) => tap(`green-${i}`));
    tap('green-10');
    expect(screen.getByText('Game Over')).toBeInTheDocument();
  });

  test('a lock tapped alone (another player locked) still works', () => {
    renderApp();
    tap('yellow-0');
    tap('yellow-11');
    expect(checked('yellow-11')).toBe(true);
    expect(checked('yellow-10')).toBe(false);
    tap('yellow-1'); // row is closed
    expect(checked('yellow-1')).toBe(false);
    tap('yellow-11'); // un-lock
    expect(checked('yellow-11')).toBe(false);
    tap('yellow-1');
    expect(checked('yellow-1')).toBe(true);
  });
});
