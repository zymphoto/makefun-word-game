// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over.
//
// ?seed=N fixes the puzzles dealt. ?shot=start|play|mid|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom, hashSeed } from './random.js';
import {
  EVENT_HINT,
  EVENT_INVALID,
  EVENT_LADDER,
  EVENT_OVER,
  EVENT_TICK,
  EVENT_VALID,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
  keyboardKeys,
  screenButtons,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
// No ?seed given: the daily puzzle, from today's date, so every day deals fresh ladders.
const seed = Number.isInteger(seedParam)
  ? seedParam
  : hashSeed(new Date().toISOString().slice(0, 10));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each climb.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Climb from ${world.state.start} to ${world.state.target}. Sixty seconds.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.over();
    if (world.state.score > best) {
      best = world.state.score;
      world.state.newBest = true;
      saveBest(best);
    }
    announce(`Time's up. Score ${world.state.score}. Best ${best}.`);
  }

  function playEvents(events) {
    if (events & EVENT_VALID) audio.valid(world.state.combo);
    if (events & EVENT_INVALID) audio.invalid();
    if (events & EVENT_LADDER) audio.ladder();
    if (events & EVENT_HINT) audio.hint();
    if (events & EVENT_TICK) audio.tick();
    if (events & EVENT_OVER) endGame();
  }

  function hitButton(x, y) {
    for (const b of screenButtons(screen)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }

  function hitKey(x, y) {
    for (const k of keyboardKeys()) {
      if (x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h) return k.letter;
    }
    return null;
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
        return;
      }
      if (screen !== SCREEN_PLAY) return;
      const button = hitButton(click.x, click.y);
      if (button === 'hint') {
        playEvents(world.useHint());
        return;
      }
      if (button === 'pause') {
        screen = SCREEN_PAUSED;
        announce('Paused.');
        return;
      }
      if (button === 'sound') {
        muted = audio.toggleMute();
        return;
      }
      const key = hitKey(click.x, click.y);
      if (key === 'ENTER') playEvents(world.submit());
      else if (key === 'BKSP') world.backspace();
      else if (key) {
        world.typeLetter(key);
        audio.click();
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) muted = audio.toggleMute();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_HINT) playEvents(world.useHint());
      for (const ch of input.takeChars()) {
        if (ch === '\b') world.backspace();
        else if (ch === '\n') playEvents(world.submit());
        else world.typeLetter(ch);
      }
    } else {
      input.takeChars();
    }
  }

  function step() {
    if (screen === SCREEN_PLAY) playEvents(world.step(STEP));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, muted);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ladder Rush. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
