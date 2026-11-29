import { DESIGN_HEIGHT, DESIGN_WIDTH } from './config.js';

export function installInput(canvas, cylinder, handlers) {
  let pointerId = null;
  let lastX = 0;

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * DESIGN_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * DESIGN_HEIGHT,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    handlers.onGesture();
    if (!handlers.canTurn()) return;
    const point = pointFromEvent(event);
    const band = cylinder.bandAt(point.y);
    if (band < 0 || point.x < 433 || point.x > 1015) return;
    cylinder.select(band);
    pointerId = event.pointerId;
    lastX = point.x;
    canvas.setPointerCapture(pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = pointFromEvent(event);
    if (pointerId !== event.pointerId) {
      canvas.style.cursor = handlers.canTurn() && cylinder.bandAt(point.y) >= 0 && point.x > 433 && point.x < 1015 ? 'grab' : 'default';
      return;
    }
    if (!handlers.canTurn()) return;
    cylinder.drag(point.x - lastX);
    lastX = point.x;
  });

  function release(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    canvas.style.cursor = 'default';
  }

  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  window.addEventListener('blur', () => { pointerId = null; });

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase() === 'r') {
      handlers.onGesture();
      handlers.onRestart();
      return;
    }
    if (event.key.toLowerCase() === 's') {
      handlers.onSoundToggle();
      return;
    }
    if (!handlers.canTurn()) return;
    if (['1', '2', '3', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(event.key)) handlers.onGesture();
    if (['1', '2', '3'].includes(event.key)) cylinder.select(Number(event.key) - 1);
    if (event.key === 'Tab' && !event.shiftKey && event.target.tagName !== 'BUTTON') {
      event.preventDefault();
      cylinder.selectNext();
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      cylinder.nudge(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
}
