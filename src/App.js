import React, { Component } from 'react';
import cloneDeep from 'lodash.clonedeep';
import { Grid } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { withStyles } from '@mui/styles';
import PortraitMode from './components/PortraitMode';
import ScoreCard, { cardTotal } from './components/ScoreCard';
import { EndGameDialog, ResetDialog, HistoryDialog, HistoryViewDialog, SettingsDialog } from './components/dialogs';
import { loadSettings, saveSettings } from './settings';
import { buildTheme, buildDialogTheme } from './colors';
import MemeDisplay from './components/MemeDisplay';
import sixSevenSound from './assets/six-seven.wav';

const scoring = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78];
const styles = (theme) => ({
  cardSubTitle: {
    color: theme.palette.grey.main,
    display: 'inline-block',
    fontWeight: 'bold',
    flexGrow: 1,
  },
  disclaimer: {
    textAlign: 'center',
    margin: `${theme.spacing(2)} auto`,
    fontSize: 14,
  },
  row: {
    height: '20%',
  },
  game: {
    backgroundColor: '#282c34',
    height: '100vh',
    paddingBottom: `env(safe-area-inset-bottom)`,
  },
});

const diceIndex = { red: 2, yellow: 3, green: 4, blue: 5 };
const blankState = {
  moves: [],
  blue: [
    new Array(12).fill(false),
    [false, false, false, false, false, false, false, false, false, false, true, false]
  ],
  blueScore: 0,
  disabledDice: new Array(6).fill(false),
  endGameDialogOpen: false,
  resetDialogOpen: false,
  historyDialogOpen: false,
  settingsDialogOpen: false,
  green: [
    new Array(12).fill(false),
    [false, false, false, false, false, false, false, false, false, false, true, false]
  ],
  greenScore: 0,
  red: [
    new Array(12).fill(false),
    [false, false, false, false, false, false, false, false, false, false, true, false]
  ],
  redScore: 0,
  strikes: new Array(4).fill(false),
  strikesScore: 0,
  yellow: [
    new Array(12).fill(false),
    [false, false, false, false, false, false, false, false, false, false, true, false]
  ],
  yellowScore: 0,
}


// The parts of the state that make up the game in progress. Dialogs, the
// meme, the viewed history entry, orientation and settings are never saved.
const GAME_KEYS = [
  'moves', 'disabledDice', 'strikes', 'strikesScore',
  'red', 'redScore', 'yellow', 'yellowScore',
  'green', 'greenScore', 'blue', 'blueScore',
];

const pickGame = (state) => GAME_KEYS.reduce((game, key) => {
  if (state[key] !== undefined) {
    game[key] = state[key];
  }
  return game;
}, {});

/** The saved game, or null. Only game keys are taken from storage. */
const loadGame = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('QwixxState') || 'null');
    return saved && typeof saved === 'object' ? pickGame(saved) : null;
  } catch (e) {
    return null;
  }
};

const LAST = 10; // index of the last number (12 on red/yellow, 2 on green/blue)
const LOCK = 11; // index of the lock

/** Score and disabled squares for a row's marks. */
const rowState = (marks) => {
  // The lock only counts as a mark when the last number is crossed.
  const numMarks = marks.filter(value => value).length - (marks[LOCK] && !marks[LAST] ? 1 : 0);
  const lastMarked = marks.lastIndexOf(true);
  const disabled = marks.map((element, i) => (i === LAST && numMarks < 5) || i < lastMarked);
  // Last number crossed with its lock: keep it tappable so it can be undone.
  if (marks[LAST] && marks[LOCK]) {
    disabled[LAST] = false;
  }
  return { score: scoring[numMarks], disabled };
};

class QuixxScoreCard extends Component {
  state = {
    ...cloneDeep(blankState),
    settings: loadSettings(),
    lastClick: null,
    showMeme: false,
    isPortrait: false, // Assume landscape initially to prevent flash
    // History entry shown in the read-only view (a parsed copy, never written back)
    viewedGame: null,
  };

  componentDidMount() {
    const handleOrientationChange = () => {
      const isPortrait = window.matchMedia('(orientation: portrait)').matches;
      // In some iOS PWA cases, matchMedia might be unreliable,
      // so we also check window dimensions as a fallback.
      const isPortraitFallback = window.innerHeight > window.innerWidth;
      this.setState({ isPortrait: isPortrait || isPortraitFallback });
    };

    // A timeout is used to work around an iOS orientation bug on initial load
    const orientationCheckTimeout = setTimeout(handleOrientationChange, 100);

    const portraitMediaQuery = window.matchMedia('(orientation: portrait)');

    // Modern way to listen for orientation changes
    if (portraitMediaQuery.addEventListener) {
      portraitMediaQuery.addEventListener('change', handleOrientationChange);
    } else {
      // Fallback for older browsers
      portraitMediaQuery.addListener(handleOrientationChange);
    }

    window.addEventListener('resize', handleOrientationChange);
    window.addEventListener('orientationchange', handleOrientationChange);

    this.removeOrientationListener = () => {
      if (portraitMediaQuery.removeEventListener) {
        portraitMediaQuery.removeEventListener('change', handleOrientationChange);
      } else {
        portraitMediaQuery.removeListener(handleOrientationChange);
      }
      window.removeEventListener('resize', handleOrientationChange);
      window.removeEventListener('orientationchange', handleOrientationChange);
      clearTimeout(orientationCheckTimeout);
    };

    // If there is a saved game, reload it. It is kept in storage (not removed)
    // so a game survives the app being killed again before the next change.
    const savedState = loadGame();
    if (savedState) {
      this.setState(savedState);
    }

    // Save the game whenever the app is hidden or closed. Mobile browsers may
    // kill a backgrounded app without firing pagehide, so visibilitychange
    // (hidden) is the reliable one; componentDidUpdate also saves every change.
    this.handlePageHide = () => this.saveGame(true);
    this.handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        this.saveGame(true);
      }
    };
    window.addEventListener('pagehide', this.handlePageHide);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  componentDidUpdate() {
    this.saveGame();
  }

  /** Writes the game (never dialogs or other transient UI) to storage when it changed. */
  saveGame = (force = false) => {
    const json = JSON.stringify(pickGame(this.state));
    if (force || json !== this.lastSavedGame) {
      this.lastSavedGame = json;
      try {
        localStorage.setItem('QwixxState', json);
      } catch (e) {
        console.error('Failed to save game:', e);
      }
    }
  }

  componentWillUnmount() {
    if (this.removeOrientationListener) {
      this.removeOrientationListener();
    }
    window.removeEventListener('pagehide', this.handlePageHide);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
  
  /**
   * Handles clicks for the colored number rows
   * @param {String} color The color of the row
   * @param {Number} index The index of the clicked square
   * @param {Boolean} isLock Whether or not the square clicked is a lock
  */
  handleClick = (color, index, isLock, isUndo = false) => {
    const { disabledDice, moves, settings, lastClick } = this.state;
    const now = Date.now();
    const [marks, disabled] = this.state[color];
    const isMarking = !marks[index];
    const dieIndex = diceIndex[color];

    // if disabled do nothing. Undo may take back a mark left of a later one
    // (the 6-7 rule's 8 on green/blue) unless the row is locked.
    if (disabled[index] && !(isUndo && !isMarking && !marks[LOCK])) {
      return;
    }

    // 6-7 rule check: decide now, apply after this square is marked
    let autoEightIndex = null;
    if (settings.is67RuleEnabled && !isLock && isMarking) {
      const isAscending = ['red', 'yellow'].includes(color);
      const sixIndex = isAscending ? 4 : 6;
      const sevenIndex = 5; // Same for both
      const eightIndex = isAscending ? 6 : 4;

      if ((index === sixIndex || index === sevenIndex) && lastClick) {
        const timeDiff = now - lastClick.timestamp;
        const otherIndex = index === sixIndex ? sevenIndex : sixIndex;

        if (lastClick.color === color && lastClick.index === otherIndex && timeDiff < 2000) {
          // Rule triggered!
          autoEightIndex = eightIndex;
        }
      }
    }

    // Undo history: a new mark goes on top; removing a mark (tap or undo)
    // takes that mark out of the history so undo never puts it back.
    if (!isLock) {
      if (isMarking) {
        moves.unshift([color, index]);
      } else {
        const at = moves.findIndex(([c, i]) => c === color && i === index);
        if (at !== -1) {
          moves.splice(at, 1);
        }
      }
    }

    // A lock tap toggles the lock and the die together when they agree
    // (another player locked the row, or it is being unlocked).
    if (isLock && marks[index] === disabledDice[dieIndex]) {
      disabledDice[dieIndex] = !disabledDice[dieIndex];
    }

    // mark the square
    marks[index] = !marks[index];

    // Crossing the last number locks the row too (it can only be tapped once
    // the row has 5 X's); taking it back unlocks the row again.
    if (!isLock && index === LAST) {
      marks[LOCK] = isMarking;
      disabledDice[dieIndex] = isMarking;
    }

    this.updateRow(color, marks);

    if (autoEightIndex !== null) {
      this.trigger67Rule(color, autoEightIndex);
    }

    // If two rows have become locked, end the game
    const lockedRows = ['red', 'yellow', 'green', 'blue']
      .filter((c) => this.state[c][0][LOCK]).length;
    if (lockedRows > 1) {
      this.setState({endGameDialogOpen: true});
    }

    if (!isLock && isMarking) {
      this.setState({ lastClick: { color, index, timestamp: now } });
    }
  }

  /** Stores a row's marks with its recomputed score and disabled squares. */
  updateRow = (color, marks) => {
    const { score, disabled } = rowState(marks);
    this.setState({
      moves: this.state.moves,
      disabledDice: this.state.disabledDice,
      [color]: [marks, disabled],
      [`${color}Score`]: score,
    });
  }

  trigger67Rule = (color, eightIndex) => {
    this.setState({ showMeme: true });

    // Play sound
    try {
      const audio = new Audio(sixSevenSound);
      audio.play().catch(error => console.error("Audio playback failed:", error));
    } catch (error) {
      console.error("Failed to play audio:", error);
    }

    setTimeout(() => {
      this.setState({ showMeme: false });
    }, 3000);

    this.handleAutoCheck(color, eightIndex);
  }

  /** Marks the 8 for the 6-7 rule and puts it on top of the undo history. */
  handleAutoCheck = (color, index) => {
    const [marks] = this.state[color];
    if (marks[index]) {
      return;
    }
    marks[index] = true;
    this.state.moves.unshift([color, index]);
    this.updateRow(color, marks);
  }

  handleClickUndo = () => {
    const moves = this.state.moves;
    if (moves.length > 0) {
      this.handleClick(moves[0][0], moves[0][1], false, true);
    }
  }

  /**
   * Handles clicks for the strike row 
   * @param {Number} index The index of the Strike that was clicked
   */
  handleClickStrikes = (index) => {
    const marks = this.state.strikes;

    // mark the square
    marks[index] = !marks[index];

    // calculate new score
    const score = marks.filter(value => value).length * 5;

    this.setState({
      strikes: marks,
      strikesScore: score,
    });

    // If all strikes have been used, end the game
    if (marks.reduce((a, b) => a + b, 0) === 4) {
      this.setState({endGameDialogOpen: true});
    }
  }

  handleReset = () => {
    this.setState(cloneDeep(blankState));
  }

  /** Theme with the user's custom row colors, rebuilt only when they change. */
  getTheme = (rowColors) => {
    const key = JSON.stringify(rowColors || {});
    if (this.themeKey !== key) {
      this.themeKey = key;
      this.theme = buildTheme(rowColors);
      this.dialogTheme = buildDialogTheme(rowColors);
    }
    return this.theme;
  };

  /** Same colors as the board theme, but normal-sized text for dialogs. */
  getDialogTheme = (rowColors) => {
    this.getTheme(rowColors);
    return this.dialogTheme;
  };

  handleSettingsChange = (settings) => {
    this.setState({ settings });
    saveSettings(settings);
  };

  handleDelete = (i) => {
    // TODO: Use proper dialog
    if (window.confirm('Are you sure you want to delete the record?'))
    {
      var history = this.getQwixxHistory().reverse();
      history.splice(i, 1);
      this.setQwixxHistory(history.reverse());
      // Cause the dialog to refresh
      this.setState({historyDialogOpen: true});
    }
  }

  /**
   * Opens the read-only view of a past game.
   * @param {Number} i Index in the history as shown (newest first)
   */
  handleView = (i) => {
    const history = this.getQwixxHistory().reverse();
    this.setState({ viewedGame: history[i] || null });
  }

  getQwixxHistory = () => JSON.parse(localStorage.getItem('QuixxHistory') || '[]');
  setQwixxHistory = (history) => localStorage.setItem("QuixxHistory", JSON.stringify(history));

  render() {
    const { classes } = this.props;
    // const theme = useTheme();
    // const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const {
      isPortrait,
      blueScore = 0,
      greenScore = 0,
      redScore = 0,
      strikesScore = 0,
      yellowScore = 0,
      endGameDialogOpen,
      resetDialogOpen,
      historyDialogOpen,
      settingsDialogOpen,
      settings,
      showMeme,
      viewedGame,
    } = this.state;

    if (isPortrait) {
      return <PortraitMode />;
    }

    const getTotalScore = () => cardTotal({ redScore, yellowScore, greenScore, blueScore, strikesScore });
  
    const handleLoss = (e) => handleRecordScore(e, false);
    const handleWin = (e) => handleRecordScore(e, true);

    const handleEndGame = () => {
      this.setState({endGameDialogOpen: true});
    };
    
    const handleRecordScore = (e, won) => {
      this.setState({endGameDialogOpen: false});
      const scores = this.getQwixxHistory();
      scores.push({
        'date': (new Date()).toISOString(),
        'score': getTotalScore(),
        'won': won,
        'state': cloneDeep({ ...this.state, viewedGame: null }),
      });
      this.setQwixxHistory(scores);
      this.handleReset();
    };

    return (
      <ThemeProvider theme={this.getTheme(settings.rowColors)}>
      <Grid
        className={classes.game}
        container
        direction="column"
        justifyContent="center"
        alignItems="center"
      >
        <ScoreCard
          card={this.state}
          rowClassName={classes.row}
          onClick={this.handleClick}
          onClickStrikes={this.handleClickStrikes}
          onClickUndo={this.handleClickUndo}
          onEndGame={handleEndGame}
          onReset={() => this.setState({resetDialogOpen: true})}
          onHistory={() => this.setState({historyDialogOpen: true})}
          onSettings={() => this.setState({settingsDialogOpen: true})}
        />

        <ThemeProvider theme={this.getDialogTheme(settings.rowColors)}>
        <MemeDisplay open={showMeme} onClose={() => this.setState({ showMeme: false })} />

        <SettingsDialog
          open={settingsDialogOpen}
          onClose={() => this.setState({settingsDialogOpen: false})}
          settings={settings}
          onSettingsChange={this.handleSettingsChange}
        />

        <EndGameDialog
          open={endGameDialogOpen}
          onClose={() => this.setState({endGameDialogOpen: false})}
          onLoss={handleLoss}
          onWin={handleWin}
          score={getTotalScore()}
        />

        <ResetDialog
          open={resetDialogOpen}
          onClose={() => this.setState({resetDialogOpen: false})}
          onReset={this.handleReset}
        />

        <HistoryDialog
          qwixxHistory={this.getQwixxHistory().reverse()}
          open={historyDialogOpen}
          onClose={() => this.setState({historyDialogOpen: false})}
          onViewHistory={this.handleView}
          onDeleteHistory={this.handleDelete}
        />

        <HistoryViewDialog
          open={!!viewedGame}
          game={viewedGame}
          boardTheme={this.getTheme(settings.rowColors)}
          onClose={() => this.setState({viewedGame: null})}
        />
        </ThemeProvider>
      </Grid>
      </ThemeProvider>
    );
  }
}

export default withStyles(styles)(React.memo(QuixxScoreCard));
