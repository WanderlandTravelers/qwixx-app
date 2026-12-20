import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';
import { ThemeProvider } from '@mui/material/styles';
import Theme from './Theme';
import { olderGame, newerGame } from './testUtils/historyFixtures';

const renderWithTheme = (ui) => {
  return render(<ThemeProvider theme={Theme}>{ui}</ThemeProvider>);
};

describe('App', () => {
  const mockMatchMedia = (matches) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: jest.fn().mockImplementation((query) => ({
        get matches() {
          if (typeof matches === 'function') {
            return matches();
          }
          return matches;
        },
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  };

  beforeEach(() => {
    // Default to landscape
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 600 });
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 800 });
  });

  test('renders PortraitMode component in portrait orientation', async () => {
    mockMatchMedia(true);
    Object.defineProperty(window, 'innerHeight', { value: 800 });
    Object.defineProperty(window, 'innerWidth', { value: 600 });

    renderWithTheme(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Please Rotate Your Device/i)).toBeInTheDocument();
    });
  });

  test('renders the game in landscape orientation', () => {
    mockMatchMedia(false);
    renderWithTheme(<App />);
    expect(screen.queryByText(/Please Rotate Your Device/i)).not.toBeInTheDocument();
  });
  
  test('does not render PortraitMode on initial load if orientation corrects itself', async () => {
    let isPortrait = true;
    mockMatchMedia(() => isPortrait);
    Object.defineProperty(window, 'innerHeight', { writable: true, value: 800 });
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 600 });

    renderWithTheme(<App />);

    // After the component mounts, simulate the browser correcting itself
    isPortrait = false;
    window.innerHeight = 600;
    window.innerWidth = 800;

    // With the setTimeout fix, the component should re-check and re-render.
    // We need to wait for this to happen.
    await waitFor(() => {
      expect(screen.queryByText(/Please Rotate Your Device/i)).not.toBeInTheDocument();
    });
  });

  test('updates orientation when orientationchange event is fired', async () => {
    let isPortrait = true;
    mockMatchMedia(() => isPortrait);
    Object.defineProperty(window, 'innerHeight', { writable: true, value: 800 });
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 600 });

    renderWithTheme(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Please Rotate Your Device/i)).toBeInTheDocument();
    });

    isPortrait = false;
    window.innerHeight = 600;
    window.innerWidth = 800;

    window.dispatchEvent(new Event('orientationchange'));

    await waitFor(() => {
      expect(screen.queryByText(/Please Rotate Your Device/i)).not.toBeInTheDocument();
    });
  });

  describe('6-7 Rule', () => {
    let now;
    const advance = (ms) => {
      now += ms;
      jest.advanceTimersByTime(ms);
    };

    beforeEach(() => {
      mockMatchMedia(false); // Ensure landscape mode for these tests
      jest.useFakeTimers();
      // Jest 24 fake timers don't mock Date.now, so drive it alongside the timers
      now = 1000000;
      jest.spyOn(Date, 'now').mockImplementation(() => now);
      window.HTMLMediaElement.prototype.play = jest.fn(() => Promise.resolve());
      localStorage.clear();
    });

    afterEach(() => {
      jest.restoreAllMocks();
      jest.useRealTimers();
    });

    test('should not auto-check 8 if the 6-7 rule is disabled', () => {
      renderWithTheme(<App />);
      // First, disable the rule
      fireEvent.click(screen.getByTestId('SettingsIcon')); // Assuming you add a test-id to your settings icon
      fireEvent.click(screen.getByLabelText(/Enable "6-7" Rule/i));
      fireEvent.click(screen.getByText('Save'));

      // Click 6 and 7 in the red row
      fireEvent.click(screen.getByTestId('red-4')); // 6
      fireEvent.click(screen.getByTestId('red-5')); // 7

      // The 8 should not be checked
      expect(screen.getByTestId('red-6')).not.toBeChecked();
    });

    test('should auto-check 8 when 6 and 7 are clicked consecutively', () => {
      renderWithTheme(<App />);
      // Ensure the rule is enabled by default

      // Click 6 and 7 in the red row
      fireEvent.click(screen.getByTestId('red-4')); // 6
      advance(500); // less than 2 seconds
      fireEvent.click(screen.getByTestId('red-5')); // 7

      // The 8 should be checked
      expect(screen.getByTestId('red-6')).toBeChecked();
    });

    test('should show the meme when the 6-7 rule is triggered', async () => {
      renderWithTheme(<App />);

      fireEvent.click(screen.getByTestId('red-4')); // 6
      advance(500);
      fireEvent.click(screen.getByTestId('red-5')); // 7

      expect(await screen.findByRole('img', { name: /6-7 Meme/i })).toBeInTheDocument();
    });

    test('should auto-check 8 in descending rows (green)', () => {
      renderWithTheme(<App />);

      // Green counts down (12..2), so 7 (index 5) comes before 6 (index 6)
      fireEvent.click(screen.getByTestId('green-5')); // 7
      advance(500);
      fireEvent.click(screen.getByTestId('green-6')); // 6

      expect(screen.getByTestId('green-4')).toBeChecked();
    });

    test('should not trigger the rule if clicks are too far apart', () => {
      renderWithTheme(<App />);

      fireEvent.click(screen.getByTestId('red-4')); // 6
      advance(2500); // More than 2 seconds
      fireEvent.click(screen.getByTestId('red-5')); // 7

      expect(screen.getByTestId('red-6')).not.toBeChecked();
    });

    test('should not re-check 8 if it is already checked', () => {
      renderWithTheme(<App />);

      // First, manually check the 8
      fireEvent.click(screen.getByTestId('red-6'));
      expect(screen.getByTestId('red-6')).toBeChecked();

      // Now, trigger the rule
      fireEvent.click(screen.getByTestId('red-4')); // 6
      advance(500);
      fireEvent.click(screen.getByTestId('red-5')); // 7

      // The 8 should remain checked, and no errors should occur.
      // We can't directly test for "no error," but if the test passes, we're good.
      expect(screen.getByTestId('red-6')).toBeChecked();
    });
  });
  describe('Row colors', () => {
    beforeEach(() => {
      mockMatchMedia(false);
      localStorage.clear();
    });

    test('a custom color from Settings is applied to the board when saved', () => {
      renderWithTheme(<App />);
      const square = screen.getByTestId('red-0');
      const before = window.getComputedStyle(square).backgroundColor;

      fireEvent.click(screen.getByTestId('SettingsIcon'));
      fireEvent.change(screen.getByTestId('color-hex-red'), { target: { value: '#000080' } });
      // Nothing is applied until Save is tapped.
      const unsaved = JSON.parse(localStorage.getItem('QwixxSettings') || 'null');
      expect(unsaved && unsaved.rowColors && unsaved.rowColors.red).toBeFalsy();
      fireEvent.click(screen.getByText('Save'));

      const saved = JSON.parse(localStorage.getItem('QwixxSettings'));
      expect(saved.rowColors.red).toBe('#000080');
      const after = window.getComputedStyle(screen.getByTestId('red-0')).backgroundColor;
      expect(after).not.toBe(before);
    });

    test('an invalid color is not saved', () => {
      renderWithTheme(<App />);
      fireEvent.click(screen.getByTestId('SettingsIcon'));
      fireEvent.change(screen.getByTestId('color-hex-red'), { target: { value: 'zzz' } });
      const saved = JSON.parse(localStorage.getItem('QwixxSettings') || 'null');
      expect(saved && saved.rowColors && saved.rowColors.red).toBeFalsy();
    });
  });

  describe('History view', () => {
    let container;
    const openHistory = () => {
      fireEvent.click(container.querySelector('.fa-trophy'));
    };

    beforeEach(() => {
      mockMatchMedia(false);
      localStorage.clear();
      // stored oldest first, shown newest first
      localStorage.setItem('QuixxHistory', JSON.stringify([olderGame, newerGame]));
      ({ container } = renderWithTheme(<App />));
    });

    test('View opens the right game (newest first) and closing returns to History', async () => {
      openHistory();
      const viewButtons = screen.getAllByLabelText('View game');
      expect(viewButtons).toHaveLength(2);

      fireEvent.click(viewButtons[1]); // second row = older game
      const card = await screen.findByTestId('history-view-card');
      expect(card).toBeInTheDocument();
      expect(screen.getAllByTestId('total-score').pop()).toHaveTextContent(String(olderGame.score));
      expect(screen.getByTestId('history-view-summary')).toHaveTextContent('Won');

      fireEvent.click(screen.getByLabelText('Close game view'));
      await waitFor(() => expect(screen.queryByTestId('history-view-card')).not.toBeInTheDocument());
      expect(screen.getByText('History')).toBeInTheDocument();

      fireEvent.click(screen.getAllByLabelText('View game')[0]); // newest game
      await screen.findByTestId('history-view-card');
      expect(screen.getByTestId('history-view-summary')).toHaveTextContent(`Total ${newerGame.score}`);
      expect(screen.getByTestId('history-view-summary')).toHaveTextContent('Lost');
    });

    test('viewing a game does not touch the live board or saved history', async () => {
      const before = localStorage.getItem('QuixxHistory');
      openHistory();
      fireEvent.click(screen.getAllByLabelText('View game')[0]);
      const card = await screen.findByTestId('history-view-card');
      // click squares inside the view
      card.querySelectorAll('[role="checkbox"]').forEach((el) => fireEvent.click(el));
      expect(localStorage.getItem('QuixxHistory')).toBe(before);
      fireEvent.click(screen.getByLabelText('Close game view'));
      fireEvent.click(screen.getByLabelText('Close'));
      await waitFor(() => expect(screen.queryByText('History')).not.toBeInTheDocument());
      // live board is still blank
      ['red', 'yellow', 'green', 'blue'].forEach((color) => {
        expect(screen.getByTestId(`${color}-0`)).toHaveAttribute('aria-checked', 'false');
      });
      expect(screen.getByTestId('total-score')).toHaveTextContent('0');
    });

    test('old entries without a card show a message', async () => {
      localStorage.setItem('QuixxHistory', JSON.stringify([{ date: '2024-05-01T00:00:00.000Z', score: 30, won: false }]));
      openHistory();
      fireEvent.click(screen.getByLabelText('View game'));
      expect(await screen.findByText('No card saved for this game')).toBeInTheDocument();
    });
  });
});
