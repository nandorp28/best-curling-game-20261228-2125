// input.js — keyboard and mouse, translated into game intentions.
// The main loop owns the state; this file only reports what the player did:
// aim moved, weight changed, turn flipped, deliver, sweep held or released.

export function attachInput(canvas, handlers) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    handlers.onAim(toGameCoords(event));
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    handlers.onPress(toGameCoords(event));
  });
  window.addEventListener('mouseup', () => handlers.onRelease());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    handlers.onWeight(event.deltaY < 0 ? 2 : -2);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) { held.add(key); return; }
    held.add(key);
    handlers.onKey(key, held);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    held.delete(key);
    handlers.onKeyUp(key, held);
  });

  return { held };
}

// Fine aim from the keyboard each frame, so holding an arrow glides the
// line instead of stepping it.
export function pollHeldKeys(held, handlers, dt) {
  if (held.has('arrowup') || held.has('w')) handlers.onAimNudge(-0.055 * dt);
  if (held.has('arrowdown') || held.has('s')) handlers.onAimNudge(0.055 * dt);
  if (held.has('arrowright')) handlers.onWeight(34 * dt);
  if (held.has('arrowleft')) handlers.onWeight(-34 * dt);
}
