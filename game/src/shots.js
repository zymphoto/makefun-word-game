// The screenshot scenes behind ?shot=start|play|mid|end. Each one plays the real
// rules forward from a fresh world: the autopilot climbs the shortest ladder path
// (one letter at a time, exactly as a player would), so every frame is what a
// short game really looks like, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { shortestPath } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One autopilot move: type the next word on the shortest path and climb. */
function autoClimb(world) {
  const state = world.state;
  const path = shortestPath(state.current, state.target);
  if (!path || path.length < 2) return;
  const next = path[1];
  state.typed = '';
  for (const ch of next) world.typeLetter(ch);
  world.submit();
}

/**
 * Set `world` to the named scene (start, play, mid or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'mid' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // Play the game forward in fixed steps, climbing a rung every 1.5 seconds.
  // In the end scene the autopilot stops climbing after 20 seconds, so the clock
  // runs out and the game really ends (a good player can otherwise extend forever).
  const seconds = name === 'end' ? 90 : name === 'mid' ? 30 : 12;
  const climbUntil = name === 'end' ? 20 : seconds;
  let sinceClimb = 0;
  for (let t = 0; t < seconds; t += STEP) {
    sinceClimb += STEP;
    if (t < climbUntil && sinceClimb >= 1.5) {
      sinceClimb = 0;
      autoClimb(world);
    }
    if (world.step(STEP) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: over ? world.state.score : 0 };
}
