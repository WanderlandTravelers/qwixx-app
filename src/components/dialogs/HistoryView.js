import React from 'react';
import { Box, Dialog, Grid, IconButton, Typography } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { Close } from '@mui/icons-material';
import ScoreCard, { hasCard } from '../ScoreCard';
import Theme from '../../Theme';

const HEADER_HEIGHT = 36;

const formatDate = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
};

/**
 * Full-screen, read-only view of one finished game's score card.
 * Uses the shared ScoreCard in read-only mode, drawn with the board theme
 * (large text, the user's row colors) under a compact dialog-sized header.
 * Nothing in it changes the game, the history or settings.
 */
export default function HistoryViewDialog(props) {
  const {
    open,
    onClose,
    game,
    boardTheme = Theme,
  } = props;

  const state = game && game.state;
  const showCard = hasCard(state);
  const won = !!(game && game.won);

  return (
    <Dialog
      fullScreen={true}
      open={open && !!game}
      onClose={onClose}
      aria-labelledby="history-view-title"
      PaperProps={{ sx: { backgroundColor: '#282c34', overflow: 'hidden' } }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          height: HEADER_HEIGHT,
          px: 2,
          backgroundColor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Typography id="history-view-title" component="h2" sx={{ fontSize: 16, fontWeight: 'bold', mr: 2 }}>
          {game ? formatDate(game.date) : ''}
        </Typography>
        <Typography sx={{ fontSize: 15, flexGrow: 1 }} data-testid="history-view-summary">
          Total {game ? game.score : ''}
          {' · '}
          <Box component="span" sx={{ fontWeight: 'bold', color: won ? 'success.main' : 'text.secondary' }}>
            {won ? 'Won' : 'Lost'}
          </Box>
        </Typography>
        <IconButton aria-label="Close game view" onClick={onClose} sx={{ p: 0.5 }}>
          <Close />
        </IconButton>
      </Box>
      {showCard
        ? (
          <ThemeProvider theme={boardTheme}>
            <Grid
              container
              direction="column"
              justifyContent="center"
              alignItems="center"
              wrap="nowrap"
              data-testid="history-view-card"
              sx={{
                height: `calc(100% - ${HEADER_HEIGHT}px)`,
                paddingBottom: 'env(safe-area-inset-bottom)',
                '& > *': { height: '20%', flexShrink: 0 },
              }}
            >
              <ScoreCard card={state} readOnly />
            </Grid>
          </ThemeProvider>
        )
        : (
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'background.paper' }}>
            <Typography sx={{ fontSize: 16, color: 'text.secondary' }}>
              No card saved for this game
            </Typography>
          </Box>
        )}
    </Dialog>
  );
}
