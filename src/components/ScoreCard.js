import React from 'react';
import ColorRow from './ColorRow';
import StrikesRow from './StrikesRow';

const noop = () => {};

/** The four color rows in card order; green and blue count down (12..2). */
export const CARD_ROWS = [
  { color: 'red', reverse: false, die: 2 },
  { color: 'yellow', reverse: false, die: 3 },
  { color: 'green', reverse: true, die: 4 },
  { color: 'blue', reverse: true, die: 5 },
];

/** Total score of a card: the four rows minus the strike penalties. */
export const cardTotal = ({
  redScore = 0,
  yellowScore = 0,
  greenScore = 0,
  blueScore = 0,
  strikesScore = 0,
}) => redScore + yellowScore + greenScore + blueScore - strikesScore;

const isRow = (row) => Array.isArray(row)
  && row.length === 2
  && Array.isArray(row[0])
  && Array.isArray(row[1])
  && row[0].length === 12
  && row[1].length === 12;

/**
 * Whether a saved game state holds a complete card (four valid color rows).
 * Old history entries may have no state at all, or a partial one.
 */
export const hasCard = (state) => !!state
  && typeof state === 'object'
  && CARD_ROWS.every(({ color }) => isRow(state[color]));

/**
 * The score card: four color rows plus the strikes/total row.
 * Shared by the live board (App) and the read-only history view.
 *
 * In live mode it passes the handlers straight through. With `readOnly`,
 * every square ignores taps, nothing shows a pointer cursor and the
 * strikes row hides its action buttons (end, reset, history, settings, undo).
 */
export default function ScoreCard(props) {
  const {
    card,
    readOnly = false,
    rowClassName,
    onClick = noop,
    onClickStrikes = noop,
    onClickUndo = noop,
    onEndGame = noop,
    onReset = noop,
    onHistory = noop,
    onSettings = noop,
  } = props;
  const {
    moves = [],
    strikes = new Array(4).fill(false),
    strikesScore = 0,
    disabledDice = [],
  } = card;

  return (
    <>
      {CARD_ROWS.map(({ color, reverse, die }) => (
        <ColorRow
          key={color}
          className={rowClassName}
          onClick={readOnly ? noop : onClick}
          readOnly={readOnly}
          score={card[`${color}Score`] || 0}
          color={color}
          reverse={reverse}
          row={card[color]}
          dieRemoved={!!disabledDice[die]}
        />
      ))}
      <StrikesRow
        className={rowClassName}
        readOnly={readOnly}
        moves={readOnly ? [] : moves}
        strikes={strikes}
        onClickUndo={onClickUndo}
        onEndGame={onEndGame}
        onReset={onReset}
        onHistory={onHistory}
        onSettings={onSettings}
        onClick={readOnly ? noop : onClickStrikes}
        totalScore={cardTotal(card)}
        strikesScore={-strikesScore}
      />
    </>
  );
}
