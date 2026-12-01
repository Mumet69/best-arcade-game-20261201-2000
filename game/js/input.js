/* Keyboard + mouse input. Movement keys are polled each frame; the
   mouse steers the drone when it moves, and a click (or Space) fires
   the repulsor pulse. Edge-triggered actions are exposed as flags the
   game loop consumes once per frame. */

/** Attach listeners to the canvas and window; return the live input state. */
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseX: 0,
    mouseY: 0,
    mouseActive: false,
    mouseDown: false,
    pulsePressed: false,
    restartPressed: false,
    startPressed: false,
    pausePressed: false,
    mutePressed: false,
  };

  const KEY_ACTIONS = {
    Space: 'pulsePressed',
    Enter: 'startPressed',
    KeyR: 'restartPressed',
    KeyP: 'pausePressed',
    KeyM: 'mutePressed',
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      const flag = KEY_ACTIONS[event.code];
      if (flag) state[flag] = true;
    }
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    state.mouseDown = true;
    if (event.button === 0) state.pulsePressed = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** A unit movement vector from WASD / arrow keys, or null when idle. */
  function keyVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  /** Clear the one-shot action flags after the game loop reads them. */
  function consumeEdges() {
    state.pulsePressed = false;
    state.restartPressed = false;
    state.startPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
  }

  return { state, keyVector, consumeEdges };
}
