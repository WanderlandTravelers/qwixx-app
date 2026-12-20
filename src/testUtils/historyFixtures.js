// Builds saved-game states the way App stores them in 'QuixxHistory'.
const scoring = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78];

/**
 * @param {Number[]} marked indexes marked in the row (10 = last number, 11 = lock)
 * @param {Boolean} lockedByOther whether another player locked this color
 */
export const makeRow = (marked = [], lockedByOther = false) => {
  const marks = new Array(12).fill(false);
  marked.forEach((i) => { marks[i] = true; });
  const numMarks = marks.filter(Boolean).length - (marks[11] && !marks[10] ? 1 : 0);
  let disabled = marks.map((_, i) => (i === 10 && numMarks < 5) || i < marks.lastIndexOf(true));
  if (lockedByOther) {
    disabled = disabled.map(() => true);
    if (marks[11]) disabled[11] = false;
  }
  return { row: [marks, disabled], score: scoring[numMarks] };
};

export const makeGame = ({ date, won, rows, strikes = [], lockedByOther = [] }) => {
  const state = { moves: [] };
  ['red', 'yellow', 'green', 'blue'].forEach((color) => {
    const { row, score } = makeRow(rows[color] || [], lockedByOther.includes(color));
    state[color] = row;
    state[`${color}Score`] = score;
  });
  state.strikes = new Array(4).fill(false).map((_, i) => strikes.includes(i));
  state.strikesScore = strikes.length * 5;
  const score = state.redScore + state.yellowScore + state.greenScore + state.blueScore - state.strikesScore;
  return { date, score, won, state };
};

// Older game: red locked by the player, yellow locked by another player, one strike. Won.
export const olderGame = makeGame({
  date: '2026-12-18T02:30:00.000Z',
  won: true,
  rows: { red: [0, 2, 3, 5, 7, 8, 9, 10, 11], yellow: [1, 2, 4, 6], green: [0, 3, 4, 7], blue: [2, 5] },
  strikes: [0],
  lockedByOther: ['yellow'],
});

// Newer game: blue locked by the player, green locked by another player, two strikes. Lost.
export const newerGame = makeGame({
  date: '2026-12-20T03:15:00.000Z',
  won: false,
  rows: { red: [1, 4, 6], yellow: [0, 3, 5, 8], green: [2, 3, 6], blue: [0, 1, 3, 4, 6, 9, 10, 11] },
  strikes: [0, 1],
  lockedByOther: ['green'],
});
