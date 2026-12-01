// input.js — keyboard and mouse, nothing else. Movement axes, sprint, action
// presses (edge-triggered through a queue) and the mouse position in both screen
// and world space (the build ghost and the axe aim live in world space).

export function createInput(canvas) {
  const input = {
    mx: 0, my: 0, sprint: false,
    mouseX: 640, mouseY: 400, mouseWorldX: 0, mouseWorldY: 0,
    mouseDown: false,
    presses: [], // queue of action names, drained once per frame by main
  };
  const keys = {};
  const press = (name) => input.presses.push(name);

  const updateAxes = () => {
    input.mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    input.my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (input.mx !== 0 && input.my !== 0) { input.mx *= 0.7071; input.my *= 0.7071; }
    input.sprint = !!(keys.ShiftLeft || keys.ShiftRight);
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) { keys[e.code] = true; updateAxes(); return; }
    keys[e.code] = true;
    updateAxes();
    if (e.code === 'KeyE') press('gather');
    else if (e.code === 'KeyF') press('eat');
    else if (e.code === 'KeyC') press('cook');
    else if (e.code === 'KeyB') press('buildToggle');
    else if (e.code === 'KeyR') press('retry');
    else if (e.code === 'Enter') press('confirm');
    else if (e.code === 'Escape') press('escape');
    else if (e.code === 'Space') { press('swing'); e.preventDefault(); }
    else if (e.code === 'Tab') { press('cycleBuild'); e.preventDefault(); }
    else if (/^Digit[1-6]$/.test(e.code)) press(`slot${e.code.slice(5)}`);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; updateAxes(); });

  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', toLocal);
  canvas.addEventListener('mousedown', (e) => { toLocal(e); input.mouseDown = true; press('click'); });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('wheel', (e) => { press(e.deltaY > 0 ? 'wheelDown' : 'wheelUp'); e.preventDefault(); }, { passive: false });

  input.drainPresses = () => { const q = input.presses; input.presses = []; return q; };
  return input;
}
