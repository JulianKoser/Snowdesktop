// Proximity magnification without changing the dock's layout or scroll position.
(() => {
  const dock = document.getElementById('dock');
  if (!dock) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, x, touch, swipedAt = -Infinity;
  function reset() {
    cancelAnimationFrame(frame); frame = 0; x = undefined;
    for (const button of dock.querySelectorAll('button')) {
      button.style.removeProperty('--dock-scale');
      button.style.removeProperty('--dock-lift');
    }
  }
  function paint() {
    frame = 0;
    if (x === undefined || reduced.matches || !document.body.classList.contains('dock-hover')) return reset();
    const buttons = [...dock.querySelectorAll('button')];
    const strengths = buttons.map(button => {
      const bounds = button.getBoundingClientRect();
      const distance = Math.abs(x - (bounds.left + bounds.width / 2));
      return Math.max(0, 1 - distance / 85);
    });
    buttons.forEach((button, index) => {
      const amount = strengths[index] ** 2;
      button.style.setProperty('--dock-scale', (1 + amount * .23).toFixed(3));
      button.style.setProperty('--dock-lift', (-amount * 5).toFixed(2) + 'px');
    });
  }
  function move(value) { x = value; if (!frame) frame = requestAnimationFrame(paint); }
  dock.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') touch = {id:event.pointerId,start:event.clientX,last:event.clientX,moved:false};
    move(event.clientX);
  });
  dock.addEventListener('pointermove', event => {
    if (touch?.id === event.pointerId) {
      if (Math.abs(event.clientX - touch.start) > 8) touch.moved = true;
      if (touch.moved && getComputedStyle(dock).touchAction !== 'pan-x') dock.scrollLeft += touch.last - event.clientX;
      touch.last = event.clientX;
    }
    move(event.clientX);
  });
  function finish(event) {
    if (touch?.id === event.pointerId) {
      if (touch.moved) swipedAt = performance.now();
      touch = undefined;
    }
    if (event.pointerType !== 'mouse') reset();
  }
  dock.addEventListener('pointerup', finish);
  dock.addEventListener('pointercancel', event => { finish(event); reset(); });
  dock.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') reset(); });
  dock.addEventListener('click', event => {
    if (performance.now() - swipedAt < 500) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  dock.addEventListener('focusin', event => {
    const button = event.target.closest('button');
    if (button) { button.scrollIntoView({block:'nearest',inline:'nearest'}); const b = button.getBoundingClientRect(); move(b.left + b.width / 2); }
  });
  dock.addEventListener('focusout', reset);
  addEventListener('blur', () => {touch=undefined;reset();});
  reduced.addEventListener('change', reset);
})();
