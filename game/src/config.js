// Constants for Ladder Rush: sizes, timing, scoring and the look of the game.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
/** Seconds on the clock at the start of a round. */
export const ROUND_SECONDS = 60;
/** Seconds added to the clock when a ladder is finished (capped at ROUND_SECONDS). */
export const TIME_BONUS = 10;
/** Hints per round and what one costs in points. */
export const HINTS_PER_ROUND = 3;
export const HINT_COST = 50;
/** Flat bonus for finishing a ladder, before the time bonus. */
export const LADDER_BONUS = 250;
/** Points for one valid rung, times the combo multiplier (1 to 5). */
export const STEP_POINTS = 100;
export const MAX_MULTIPLIER = 5;
export const BEST_KEY = 'ladder-rush-best';

export const COLORS = {
  paper: '#f6efe3',
  paperDark: '#ece1cd',
  ink: '#22303c',
  inkSoft: '#5c6b78',
  faint: '#8a7f6d',
  card: '#fffdf7',
  coral: '#e4572e',
  gold: '#d9a441',
  goldSoft: '#f3d9a0',
  teal: '#2a9d8f',
  tealSoft: '#cde8e2',
  red: '#c0392b',
  green: '#3d7a4a',
  key: '#e9dfc9',
  keyDown: '#d9a441',
};
