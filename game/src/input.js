// Emberkeeper — keyboard and mouse input, reduced to plain actions.
// The world reads this object; it never touches DOM events itself.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: 640,
    aimY: 200,
    firing: false,
    pressed: new Set(), // one-frame action keys: pause, restart, mute, confirm
  };

  function refreshMove() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    state.moveX = len > 0 ? x / len : 0;
    state.moveY = len > 0 ? y / len : 0;
  }

  function aimFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    state.aimX = (event.clientX - rect.left) * scaleX;
    state.aimY = (event.clientY - rect.top) * scaleY;
  }

  const onKeyDown = (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'KeyP') state.pressed.add('pause');
    if (event.code === 'KeyR') state.pressed.add('restart');
    if (event.code === 'KeyM') state.pressed.add('mute');
    if (event.code === 'Enter' || event.code === 'Space') state.pressed.add('confirm');
    if (event.code === 'Space') state.firing = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    refreshMove();
  };

  const onKeyUp = (event) => {
    keys.delete(event.code);
    if (event.code === 'Space') state.firing = false;
    refreshMove();
  };

  const onMouseMove = (event) => aimFromEvent(event);
  const onMouseDown = (event) => {
    aimFromEvent(event);
    if (event.button === 0) state.firing = true;
  };
  const onMouseUp = (event) => {
    if (event.button === 0) state.firing = false;
  };
  const onClick = (event) => {
    aimFromEvent(event);
    state.pressed.add('confirm');
  };
  const onBlur = () => {
    keys.clear();
    state.firing = false;
    refreshMove();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('click', onClick);

  return {
    state,
    // Called once per frame after the world has read the actions.
    endFrame() {
      state.pressed.clear();
    },
    detach() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('click', onClick);
    },
  };
}
