export function attachEdgeSwipeBack(root, onBack, { edge = 24, distance = 80 } = {}) {
  let start = null;

  const down = e => {
    const left = root.getBoundingClientRect().left;
    start = e.clientX - left < edge ? { x: e.clientX, y: e.clientY } : null;
  };
  const up = e => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (dx > distance && dx > Math.abs(dy)) onBack();
  };
  const cancel = () => { start = null; };

  root.addEventListener("pointerdown", down);
  root.addEventListener("pointerup", up);
  root.addEventListener("pointercancel", cancel);
  return () => {
    root.removeEventListener("pointerdown", down);
    root.removeEventListener("pointerup", up);
    root.removeEventListener("pointercancel", cancel);
  };
}
