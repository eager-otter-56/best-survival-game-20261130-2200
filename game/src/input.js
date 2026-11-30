// input.js — keyboard + mouse state for EMBERWAKE.
// One job: track what the player is pressing and where the mouse is.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false, // consumed by the game loop each frame
    wheelDelta: 0,
    anyKey: false,
    // Test hooks: the self-test drives these directly.
    press(key) { this.keys.add(key); this.anyKey = true; },
    release(key) { this.keys.delete(key); },
    clickAt(x, y) { this.mouseX = x; this.mouseY = y; this.clicked = true; },
    isDown(key) { return this.keys.has(key); },
    axisX() {
      let x = 0;
      if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
      if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
      return x;
    },
    axisY() {
      let y = 0;
      if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
      if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
      return y;
    },
    sprinting() { return this.isDown('ShiftLeft') || this.isDown('ShiftRight'); },
    consumeClick() {
      const c = this.clicked;
      this.clicked = false;
      return c;
    },
  };

  const keyHandler = (e) => {
    const gameKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown',
      'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'KeyB', 'KeyF', 'KeyC',
      'KeyR', 'Escape', 'Enter', 'ShiftLeft', 'ShiftRight',
      'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];
    if (gameKeys.includes(e.code)) e.preventDefault();
    input.keys.add(e.code);
    input.anyKey = true;
  };
  const keyUp = (e) => { input.keys.delete(e.code); };
  const mouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  const mouseDown = (e) => {
    mouseMove(e);
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
  };
  const mouseUp = (e) => { if (e.button === 0) input.mouseDown = false; };
  const wheel = (e) => {
    e.preventDefault();
    input.wheelDelta += e.deltaY > 0 ? 1 : -1;
  };

  window.addEventListener('keydown', keyHandler);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  window.addEventListener('mouseup', mouseUp);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
