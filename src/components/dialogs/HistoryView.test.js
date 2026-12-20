import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import HistoryViewDialog from './HistoryView';
import { buildDialogTheme } from '../../colors';
import { olderGame, newerGame } from '../../testUtils/historyFixtures';

const renderView = (props) => render(
  <ThemeProvider theme={buildDialogTheme()}>
    <HistoryViewDialog open onClose={() => {}} {...props} />
  </ThemeProvider>
);

const checkedIndexes = (color) => [...Array(12).keys()]
  .filter((i) => screen.getByTestId(`${color}-${i}`).getAttribute('aria-checked') === 'true');

describe('HistoryViewDialog', () => {
  test('shows the saved card: marks, locks, row scores, strikes and total', () => {
    renderView({ game: olderGame });
    expect(checkedIndexes('red')).toEqual([0, 2, 3, 5, 7, 8, 9, 10, 11]);
    expect(checkedIndexes('yellow')).toEqual([1, 2, 4, 6]);
    expect(checkedIndexes('green')).toEqual([0, 3, 4, 7]);
    expect(checkedIndexes('blue')).toEqual([2, 5]);
    // closed lock icon on the red row, open lock elsewhere
    expect(screen.getByTestId('red-11').querySelector('[data-testid="LockIcon"]')).toBeInTheDocument();
    expect(screen.getByTestId('blue-11').querySelector('[data-testid="LockOpenOutlinedIcon"]')).toBeInTheDocument();
    expect(screen.getByTestId('red-score')).toHaveTextContent('45');
    expect(screen.getByTestId('yellow-score')).toHaveTextContent('10');
    expect(screen.getByTestId('strike-0')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('strike-1')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('strikes-score')).toHaveTextContent('-5');
    expect(screen.getByTestId('total-score')).toHaveTextContent(String(olderGame.score));
    expect(screen.getByTestId('history-view-summary')).toHaveTextContent(`Total ${olderGame.score}`);
    expect(screen.getByTestId('history-view-summary')).toHaveTextContent('Won');
  });

  test('is read-only: tapping squares and strikes changes nothing', () => {
    const game = JSON.parse(JSON.stringify(newerGame));
    const before = JSON.stringify(game);
    renderView({ game });
    ['red-0', 'red-1', 'blue-11', 'green-0', 'yellow-10', 'yellow-11'].forEach((id) => {
      const el = screen.getByTestId(id);
      const checked = el.getAttribute('aria-checked');
      fireEvent.click(el);
      expect(screen.getByTestId(id)).toHaveAttribute('aria-checked', checked);
      expect(el).toHaveAttribute('aria-readonly', 'true');
    });
    fireEvent.click(screen.getByTestId('strike-3'));
    expect(screen.getByTestId('strike-3')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('total-score')).toHaveTextContent(String(newerGame.score));
    expect(JSON.stringify(game)).toBe(before);
    // no board action buttons in the view
    expect(screen.queryByTestId('SettingsIcon')).not.toBeInTheDocument();
    expect(window.getComputedStyle(screen.getByTestId('red-0')).cursor).toBe('default');
    expect(screen.getByTestId('history-view-summary')).toHaveTextContent('Lost');
  });

  test('entries without a saved card show a message', () => {
    renderView({ game: { date: '2025-01-01T00:00:00.000Z', score: 42, won: true } });
    expect(screen.getByText('No card saved for this game')).toBeInTheDocument();
    expect(screen.queryByTestId('history-view-card')).not.toBeInTheDocument();
    expect(screen.getByTestId('history-view-summary')).toHaveTextContent('Total 42');
  });

  test('a state with missing rows shows the message instead of crashing', () => {
    const { blue, ...partial } = olderGame.state;
    renderView({ game: { ...olderGame, state: partial } });
    expect(screen.getByText('No card saved for this game')).toBeInTheDocument();
  });

  test('close button calls onClose', () => {
    const onClose = jest.fn();
    renderView({ game: olderGame, onClose });
    fireEvent.click(screen.getByLabelText('Close game view'));
    expect(onClose).toHaveBeenCalled();
  });
});
