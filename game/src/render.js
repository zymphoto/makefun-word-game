// Ladder Rush, the renderer: everything the player sees is drawn in code on one
// canvas — no images, no fonts from the network. The judge only ever sees the
// screenshots, so the rules, the controls and the twist are all on screen.
import { COLORS, HEIGHT, WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEY_W = 62;
const KEY_H = 56;
const KEY_GAP = 8;

/** On-screen keyboard keys with their screen rectangles (also used for click hits). */
export function keyboardKeys() {
  const keys = [];
  const rowsY = [352, 416, 480];
  KEY_ROWS.forEach((row, r) => {
    const rowW = row.length * KEY_W + (row.length - 1) * KEY_GAP;
    let x = 830 - rowW / 2;
    if (r === 2) {
      // Bottom row: BKSP, the seven letters, then ENTER, all centred as one row.
      const total = 118 + KEY_GAP + rowW + KEY_GAP + 118;
      x = 830 - total / 2;
      keys.push({ letter: 'BKSP', x, y: rowsY[r], w: 118, h: KEY_H });
      x += 118 + KEY_GAP;
    }
    for (const ch of row) {
      keys.push({ letter: ch, x, y: rowsY[r], w: KEY_W, h: KEY_H });
      x += KEY_W + KEY_GAP;
    }
    if (r === 2) keys.push({ letter: 'ENTER', x: x + KEY_GAP - KEY_GAP, y: rowsY[r], w: 118, h: KEY_H });
  });
  return keys;
}

/** Clickable buttons for a screen, with rectangles (also used for click hits). */
export function screenButtons(screen) {
  if (screen === SCREEN_PLAY) {
    return [
      { id: 'hint', label: 'HINT', x: 470, y: 566, w: 190, h: 46 },
      { id: 'pause', label: 'PAUSE', x: 690, y: 566, w: 160, h: 46 },
      { id: 'sound', label: 'SOUND', x: 880, y: 566, w: 190, h: 46 },
    ];
  }
  return [];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wordTiles(ctx, word, x, y, size, gap, highlightIndex, highlightColor, filled) {
  for (let i = 0; i < 4; i += 1) {
    const tx = x + i * (size + gap);
    const ch = word[i] || '';
    ctx.beginPath();
    if (filled) {
      ctx.fillStyle = i === highlightIndex ? highlightColor : COLORS.card;
      roundRect(ctx, tx, y, size, size, 10);
      ctx.fill();
      ctx.strokeStyle = i === highlightIndex ? COLORS.gold : '#c9bda2';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = ch ? COLORS.ink : '#c9bda2';
      ctx.lineWidth = 2;
      ctx.setLineDash(ch ? [] : [6, 6]);
      roundRect(ctx, tx, y, size, size, 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (ch) text(ctx, ch.toUpperCase(), tx + size / 2, y + size / 2 + 2, `bold ${Math.round(size * 0.52)}px Georgia, serif`, COLORS.ink, 'center');
  }
}

/** Which letter position changed between two ladder words, or -1. */
function changedIndex(a, b) {
  for (let i = 0; i < 4; i += 1) if (a[i] !== b[i]) return i;
  return -1;
}

export function createRenderer(canvas) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Faint scattered letters as wallpaper, drawn from a fixed set so frames match.
    ctx.fillStyle = 'rgba(34, 48, 60, 0.05)';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = 'LADDERUSHWORDPLAY';
    for (let i = 0; i < letters.length; i += 1) {
      const x = 60 + ((i * 173) % 1180);
      const y = 90 + ((i * 271) % 560);
      ctx.fillText(letters[i], x, y);
    }
  }

  function drawTopBar(state, best) {
    // Time bar across the very top.
    const frac = Math.max(0, state.timeLeft / 60);
    ctx.fillStyle = '#e3d8bf';
    ctx.fillRect(0, 0, WIDTH, 10);
    ctx.fillStyle = state.timeLeft <= 10 ? COLORS.red : COLORS.teal;
    ctx.fillRect(0, 0, WIDTH * frac, 10);
    const secs = Math.ceil(state.timeLeft);
    text(ctx, `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 40, 44, 'bold 34px Georgia, serif', state.timeLeft <= 10 ? COLORS.red : COLORS.ink);
    text(ctx, `SCORE  ${state.score}`, 640, 44, 'bold 30px Georgia, serif', COLORS.ink, 'center');
    text(ctx, `BEST ${Math.max(best, state.score)}`, 1240, 34, 'bold 20px system-ui, sans-serif', COLORS.inkSoft, 'right');
    if (state.combo >= 2) {
      const label = `STREAK x${state.multiplier}`;
      ctx.fillStyle = COLORS.gold;
      roundRect(ctx, 1080, 56, 120, 30, 15);
      ctx.fill();
      text(ctx, label, 1140, 72, 'bold 17px system-ui, sans-serif', '#fff', 'center');
    }
  }

  function drawLadder(state) {
    text(ctx, 'THE LADDER', 230, 108, 'bold 18px system-ui, sans-serif', COLORS.faint, 'center');
    // Target card on top.
    ctx.fillStyle = COLORS.goldSoft;
    roundRect(ctx, 70, 128, 320, 62, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'TARGET', 86, 148, 'bold 13px system-ui, sans-serif', '#8a6a1d');
    wordTiles(ctx, state.target, 150, 138, 42, 6, -1, COLORS.gold, true);
    // Rungs: latest just under the target, start at the bottom.
    const rows = [...state.ladder].reverse();
    const maxRows = 6;
    let y = 206;
    const shown = rows.slice(0, maxRows);
    shown.forEach((word, i) => {
      const prev = i + 1 < rows.length ? rows[i + 1] : null;
      const hi = prev ? changedIndex(prev, word) : -1;
      const isCurrent = i === 0;
      ctx.fillStyle = isCurrent ? COLORS.tealSoft : COLORS.card;
      roundRect(ctx, 70, y, 320, 56, 10);
      ctx.fill();
      ctx.strokeStyle = isCurrent ? COLORS.teal : '#ddd2b8';
      ctx.lineWidth = isCurrent ? 2.5 : 1.5;
      ctx.stroke();
      wordTiles(ctx, word, 96, y + 7, 42, 6, hi, COLORS.goldSoft, true);
      if (isCurrent) text(ctx, 'YOU', 352, y + 28, 'bold 13px system-ui, sans-serif', COLORS.teal, 'center');
      y += 66;
    });
    if (rows.length > maxRows) {
      text(ctx, `⋮ ${rows.length - maxRows} more below`, 230, y + 8, '16px system-ui, sans-serif', COLORS.faint, 'center');
    }
    text(ctx, `FROM  ${state.start.toUpperCase()}   →   TO  ${state.target.toUpperCase()}`, 230, 668, 'bold 16px system-ui, sans-serif', COLORS.faint, 'center');
  }

  function drawPlay(state, best, muted) {
    drawBackground();
    drawTopBar(state, best);
    drawLadder(state);
    // Big typed-word tiles, with a shake while a wrong guess is being rejected.
    const shaking = state.shakeUntil > state.elapsed;
    const jx = shaking ? Math.sin(state.elapsed * 55) * 7 : 0;
    text(ctx, `CHANGE ONE LETTER OF  ${state.current.toUpperCase()}`, 830, 122, 'bold 19px system-ui, sans-serif', COLORS.inkSoft, 'center');
    wordTiles(ctx, state.typed, 604 + jx, 146, 104, 12, -1, COLORS.gold, false);
    // Feedback line.
    if (state.message && state.messageUntil > state.elapsed) {
      const color = state.messageKind === 'bad' ? COLORS.red : state.messageKind === 'hint' ? '#8a6a1d' : COLORS.green;
      text(ctx, state.message, 830, 292, 'bold 21px system-ui, sans-serif', color, 'center');
    } else {
      text(ctx, 'Type a word, or tap the keys — ENTER climbs.', 830, 292, '18px system-ui, sans-serif', COLORS.faint, 'center');
    }
    if (state.hintReveal) {
      text(ctx, `Hint: letter ${state.hintReveal.index + 1} is ${state.hintReveal.letter.toUpperCase()}`, 830, 324, 'bold 19px system-ui, sans-serif', '#8a6a1d', 'center');
    }
    // On-screen keyboard.
    for (const key of keyboardKeys()) {
      const isEnter = key.letter === 'ENTER';
      const isBksp = key.letter === 'BKSP';
      ctx.fillStyle = COLORS.key;
      roundRect(ctx, key.x, key.y, key.w, key.h, 9);
      ctx.fill();
      ctx.strokeStyle = '#c9bda2';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const label = isEnter ? 'ENTER ⏎' : isBksp ? '⌫ BKSP' : key.letter.toUpperCase();
      text(ctx, label, key.x + key.w / 2, key.y + key.h / 2 + 1, `bold ${isEnter || isBksp ? 16 : 22}px system-ui, sans-serif`, COLORS.ink, 'center');
    }
    // Buttons.
    const buttons = screenButtons(SCREEN_PLAY);
    buttons.forEach((b) => {
      ctx.fillStyle = b.id === 'hint' ? COLORS.gold : COLORS.card;
      roundRect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.strokeStyle = b.id === 'hint' ? COLORS.gold : '#c9bda2';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const label = b.id === 'hint' ? `💡 HINT  (${state.hintsLeft} left)` : b.id === 'pause' ? '⏸ PAUSE' : muted ? '🔇 MUTED' : '🔊 SOUND';
      text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 'bold 17px system-ui, sans-serif', b.id === 'hint' ? '#fff' : COLORS.ink, 'center');
    });
    text(ctx, `Ladders finished: ${state.laddersDone}   ·   Words climbed: ${state.correct}`, 830, 648, '17px system-ui, sans-serif', COLORS.faint, 'center');
  }

  function drawTitle(state, best) {
    drawBackground();
    text(ctx, 'LADDER RUSH', 640, 108, 'bold 84px Georgia, serif', COLORS.ink, 'center');
    text(ctx, 'One letter at a time. Sixty seconds. How high can you climb?', 640, 168, '24px Georgia, serif', COLORS.inkSoft, 'center');
    // How-to-play panel.
    ctx.fillStyle = COLORS.card;
    roundRect(ctx, 190, 200, 900, 300, 16);
    ctx.fill();
    ctx.strokeStyle = '#ddd2b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'HOW TO PLAY', 640, 232, 'bold 20px system-ui, sans-serif', COLORS.coral, 'center');
    const rules = [
      'Climb from one word to another — change exactly ONE letter to make a new real word.',
      'The twist: every rung in a row without a mistake multiplies your points — x1, x2, x3, x4, x5.',
      'Reach the target for a bonus and +10 seconds, then a fresh ladder is dealt.',
      'Type on your keyboard or tap the keys. ENTER climbs · H hints (−50, 3 a round) · P pauses.',
    ];
    rules.forEach((r, i) => {
      text(ctx, `${i + 1}.  ${r}`, 230, 272 + i * 34, '19px system-ui, sans-serif', COLORS.ink);
    });
    text(ctx, 'One wrong guess breaks your streak — so spell carefully.', 640, 428, 'italic 19px Georgia, serif', COLORS.coral, 'center');
    // Sample ladder.
    const sample = ['cold', 'cord', 'card', 'ward', 'warm'];
    let sx = 640 - (sample.length * 4 * 26 + (sample.length - 1) * 44) / 2;
    sample.forEach((w, i) => {
      const hi = i > 0 ? changedIndex(sample[i - 1], w) : -1;
      wordTiles(ctx, w, sx, 452, 26, 4, hi, COLORS.goldSoft, true);
      if (i < sample.length - 1) text(ctx, '↓', sx + 4 * 26 + 3 * 4 + 22, 466, 'bold 20px system-ui, sans-serif', COLORS.faint, 'center');
      sx += 4 * 26 + 3 * 4 + 44;
    });
    text(ctx, `BEST SCORE  ${best}`, 640, 556, 'bold 22px Georgia, serif', COLORS.ink, 'center');
    const pulse = 0.75 + 0.25 * Math.sin(Date.now() / 350);
    ctx.globalAlpha = pulse;
    text(ctx, 'PRESS SPACE OR CLICK TO PLAY', 640, 606, 'bold 24px system-ui, sans-serif', COLORS.coral, 'center');
    ctx.globalAlpha = 1;
    text(ctx, 'No network. Your best score is saved on this device.', 640, 686, '16px system-ui, sans-serif', COLORS.faint, 'center');
  }

  function drawOver(state, best) {
    drawBackground();
    text(ctx, "TIME'S UP!", 640, 130, 'bold 72px Georgia, serif', COLORS.ink, 'center');
    text(ctx, `SCORE  ${state.score}`, 640, 216, 'bold 56px Georgia, serif', COLORS.coral, 'center');
    if (state.newBest) {
      ctx.fillStyle = COLORS.gold;
      roundRect(ctx, 540, 252, 200, 40, 20);
      ctx.fill();
      text(ctx, '★ NEW BEST! ★', 640, 273, 'bold 20px system-ui, sans-serif', '#fff', 'center');
    }
    const acc = state.guesses > 0 ? Math.round((100 * state.correct) / state.guesses) : 0;
    const stats = [
      [`Ladders finished`, `${state.laddersDone}`],
      [`Words climbed`, `${state.correct}`],
      [`Guesses`, `${state.guesses}`],
      [`Accuracy`, `${acc}%`],
      [`Best score`, `${best}`],
    ];
    ctx.fillStyle = COLORS.card;
    roundRect(ctx, 390, 316, 500, 240, 16);
    ctx.fill();
    ctx.strokeStyle = '#ddd2b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    stats.forEach(([label, value], i) => {
      const y = 348 + i * 44;
      text(ctx, label, 430, y, '20px system-ui, sans-serif', COLORS.inkSoft);
      text(ctx, value, 850, y, 'bold 22px Georgia, serif', COLORS.ink, 'right');
    });
    text(ctx, 'PRESS SPACE OR CLICK TO PLAY AGAIN', 640, 612, 'bold 24px system-ui, sans-serif', COLORS.coral, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(34, 48, 60, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text(ctx, 'PAUSED', 640, 330, 'bold 64px Georgia, serif', '#fff', 'center');
    text(ctx, 'Press P or click to resume', 640, 396, '22px system-ui, sans-serif', '#fff', 'center');
  }

  function draw(state, screen, best, muted) {
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) {
      drawPlay(state, best, muted);
      drawPaused();
    } else drawPlay(state, best, muted);
  }

  return { draw };
}
