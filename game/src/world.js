// Ladder Rush, the world: one 60-second round of word ladders.
//
// The twist: change ONE letter at a time to climb from the start word to the
// target word, and every rung you climb in a row without a mistake multiplies
// your points (x1, x2, x3, x4, x5). A wrong guess breaks the streak. Finish a
// ladder for a bonus plus extra seconds, then a fresh puzzle is dealt.
import {
  HINTS_PER_ROUND,
  HINT_COST,
  LADDER_BONUS,
  MAX_MULTIPLIER,
  ROUND_SECONDS,
  STEP_POINTS,
  TIME_BONUS,
} from './config.js';
import { isWord, oneAway, pickPuzzle, shortestPath } from './words.js';

export const EVENT_VALID = 1;
export const EVENT_INVALID = 2;
export const EVENT_LADDER = 4;
export const EVENT_OVER = 8;
export const EVENT_HINT = 16;
export const EVENT_TICK = 32;

export function createWorld(rng) {
  const state = {
    playing: false,
    over: false,
    timeLeft: ROUND_SECONDS,
    score: 0,
    combo: 0,
    multiplier: 1,
    start: 'cold',
    target: 'warm',
    ladder: ['cold'],
    current: 'cold',
    typed: '',
    hintsLeft: HINTS_PER_ROUND,
    hintReveal: null,
    laddersDone: 0,
    guesses: 0,
    correct: 0,
    message: '',
    messageKind: '',
    messageUntil: 0,
    shakeUntil: 0,
    elapsed: 0,
    lastTickSecond: -1,
    newBest: false,
  };

  function dealPuzzle() {
    const puzzle = pickPuzzle(rng);
    state.start = puzzle.start;
    state.target = puzzle.target;
    state.ladder = [puzzle.start];
    state.current = puzzle.start;
    state.typed = '';
    state.hintReveal = null;
  }

  function say(text, kind) {
    state.message = text;
    state.messageKind = kind;
    state.messageUntil = state.elapsed + 2.2;
  }

  function reset() {
    state.playing = true;
    state.over = false;
    state.timeLeft = ROUND_SECONDS;
    state.score = 0;
    state.combo = 0;
    state.multiplier = 1;
    state.hintsLeft = HINTS_PER_ROUND;
    state.laddersDone = 0;
    state.guesses = 0;
    state.correct = 0;
    state.elapsed = 0;
    state.lastTickSecond = -1;
    state.newBest = false;
    state.message = '';
    state.messageKind = '';
    state.shakeUntil = 0;
    dealPuzzle();
  }

  /** Advance the clock; returns an event bitmask. */
  function step(dt) {
    let events = 0;
    if (!state.playing || state.over) return events;
    state.elapsed += dt;
    state.timeLeft -= dt;
    const whole = Math.ceil(state.timeLeft);
    if (state.timeLeft <= 10 && whole !== state.lastTickSecond && state.timeLeft > 0) {
      state.lastTickSecond = whole;
      events |= EVENT_TICK;
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.playing = false;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  function typeLetter(ch) {
    if (!state.playing || state.over) return;
    if (state.typed.length < 4) state.typed += ch;
  }

  function backspace() {
    if (!state.playing || state.over) return;
    state.typed = state.typed.slice(0, -1);
  }

  /** Submit the typed word as the next rung. Returns an event bitmask. */
  function submit() {
    if (!state.playing || state.over) return 0;
    const word = state.typed.toLowerCase();
    if (word.length < 4) {
      say('Type all 4 letters first.', 'bad');
      return 0;
    }
    state.guesses += 1;
    if (!isWord(word)) {
      state.combo = 0;
      state.multiplier = 1;
      state.shakeUntil = state.elapsed + 0.35;
      say(`${word.toUpperCase()} is not in the word list. Streak lost.`, 'bad');
      return EVENT_INVALID;
    }
    if (word === state.current) {
      state.combo = 0;
      state.multiplier = 1;
      state.shakeUntil = state.elapsed + 0.35;
      say('That is the word you are standing on.', 'bad');
      return EVENT_INVALID;
    }
    if (!oneAway(state.current, word)) {
      state.combo = 0;
      state.multiplier = 1;
      state.shakeUntil = state.elapsed + 0.35;
      say('Change exactly ONE letter.', 'bad');
      return EVENT_INVALID;
    }
    state.correct += 1;
    state.combo += 1;
    state.multiplier = Math.min(state.combo, MAX_MULTIPLIER);
    const gained = STEP_POINTS * state.multiplier;
    state.score += gained;
    state.ladder.push(word);
    state.current = word;
    state.typed = '';
    state.hintReveal = null;
    if (word === state.target) {
      const bonus = LADDER_BONUS + Math.round(state.timeLeft) * 5;
      state.score += bonus;
      state.laddersDone += 1;
      state.timeLeft = Math.min(ROUND_SECONDS, state.timeLeft + TIME_BONUS);
      say(`Ladder done! +${bonus} bonus, +${TIME_BONUS}s.`, 'good');
      dealPuzzle();
      return EVENT_LADDER;
    }
    say(`+${gained}  (streak x${state.multiplier})`, 'good');
    return EVENT_VALID;
  }

  /** Reveal one letter of the shortest path onward. Costs points, limited per round. */
  function useHint() {
    if (!state.playing || state.over) return 0;
    if (state.hintsLeft <= 0) {
      say('No hints left this round.', 'bad');
      return 0;
    }
    const path = shortestPath(state.current, state.target);
    if (!path || path.length < 2) return 0;
    const next = path[1];
    let index = -1;
    for (let i = 0; i < 4; i += 1) {
      if (next[i] !== state.current[i]) {
        index = i;
        break;
      }
    }
    if (index < 0) return 0;
    state.hintsLeft -= 1;
    state.score = Math.max(0, state.score - HINT_COST);
    state.hintReveal = { index, letter: next[index] };
    say(`Hint: letter ${index + 1} becomes ${next[index].toUpperCase()}  (−${HINT_COST})`, 'hint');
    return EVENT_HINT;
  }

  return {
    state,
    reset,
    step,
    typeLetter,
    backspace,
    submit,
    useHint,
  };
}
