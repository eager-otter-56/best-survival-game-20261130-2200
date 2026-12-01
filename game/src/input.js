// input.js — keyboard + mouse state for the game. One clear job: turn raw
// browser events into the small set of facts the game loop reads.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640, mouseY: 400, mouseWorldX: 0, mouseWorldY: 0,
    mouseDown: false, clicked: false, // clicked is consumed by main each frame
    justPressed: new Set(),
    anyKey: false,
  };
  const code = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.justPressed.add(e.code);
    input.keys.add(e.code);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseDown = false; });
  input.pressed = (c) => input.justPressed.has(c);
  input.down = (c) => input.keys.has(c);
  input.endFrame = () => { input.justPressed.clear(); input.clicked = false; };
  return input;
}
