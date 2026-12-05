// Keyboard and mouse input: letters queue up as typed characters, the special keys
// queue up as actions, and clicks queue up as canvas points for the game to hit-test.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_HINT = 8;

export function createInput(canvas) {
  let actions = 0;
  const chars = [];
  const clicks = [];

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'm' || key === 'M') {
      actions |= ACTION_MUTE;
    } else if (key === 'h' || key === 'H') {
      actions |= ACTION_HINT;
    } else if (key === 'Backspace') {
      chars.push('\b');
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      chars.push(key.toLowerCase());
    }
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    clicks.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeChars() {
      return chars.splice(0, chars.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
