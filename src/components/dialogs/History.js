import React from 'react';
import {
  Box,
  Dialog,
  DialogContent,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Close, DeleteForever, Visibility } from '@mui/icons-material';

// The app theme uses a very large base font (28) for the score card.
// The history dialog is shown full screen, usually on a phone in landscape,
// so it uses compact sizes to fit many rows on screen.
const compactCell = {
  fontSize: 15,
  lineHeight: 1.2,
  py: 0.5,
  px: 1,
};

const iconButtonSx = { p: 0.5 };

export default function HistoryDialog(props) {
  const {
    open,
    onClose,
    onViewHistory,
    onDeleteHistory,
    qwixxHistory,
  } = props;

  const scores = qwixxHistory.map((item) => item.score);
  const wins = qwixxHistory.map((item) => item.won);
  const hasGames = scores.length > 0;
  const averageScore = hasGames ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const highScore = hasGames ? Math.max(...scores) : 0;
  const winRate = hasGames ? Math.round(100 * wins.reduce((a, b) => a + b, 0) / wins.length) : 0;

  return (
    <Dialog
      fullScreen={true}
      open={open}
      onClose={onClose}
      aria-labelledby="history-dialog-title"
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 0.5,
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Typography id="history-dialog-title" component="h2" sx={{ fontSize: 18, fontWeight: 'bold', mr: 2 }}>
          History
        </Typography>
        <Typography sx={{ fontSize: 15, color: 'text.secondary', flexGrow: 1 }}>
          {hasGames
            ? `${scores.length} games · Avg ${averageScore} · High ${highScore} · Win ${winRate}%`
            : 'No games yet'}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} sx={iconButtonSx}>
          <Close />
        </IconButton>
      </Box>
      <DialogContent sx={{ p: 0 }}>
        <TableContainer>
          <Table size="small" stickyHeader aria-label="game history">
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...compactCell, fontWeight: 'bold' }}>Date</TableCell>
                <TableCell sx={{ ...compactCell, fontWeight: 'bold' }} align="right">Score</TableCell>
                <TableCell sx={{ ...compactCell, fontWeight: 'bold' }} align="center">Win</TableCell>
                <TableCell sx={{ ...compactCell, fontWeight: 'bold' }} align="center">View</TableCell>
                <TableCell sx={{ ...compactCell, fontWeight: 'bold' }} align="center">Delete</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {qwixxHistory.map((row, i) => (
                <TableRow key={i} hover>
                  <TableCell sx={compactCell} component="th" scope="row">
                    {new Date(row.date).toLocaleDateString()} {new Date(row.date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </TableCell>
                  <TableCell sx={compactCell} align="right">{row.score}</TableCell>
                  <TableCell sx={compactCell} align="center">{row.won ? '✓' : ''}</TableCell>
                  <TableCell sx={compactCell} align="center">
                    <IconButton aria-label="View game" size="small" sx={iconButtonSx} onClick={() => onViewHistory(i)}>
                      <Visibility fontSize="small" />
                    </IconButton>
                  </TableCell>
                  <TableCell sx={compactCell} align="center">
                    <IconButton aria-label="Delete game" size="small" sx={iconButtonSx} onClick={() => onDeleteHistory(i)}>
                      <DeleteForever fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
    </Dialog>
  );
}
