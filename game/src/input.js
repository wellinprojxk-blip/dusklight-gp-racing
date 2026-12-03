// DUSKLIGHT GP - keyboard state and one-shot actions.
DG.Input = (function () {
  'use strict';

  const state = {
    up: false, down: false, left: false, right: false, space: false,
    steer: 0, throttle: 0, brake: 0, nitro: false,
    actions: []
  };

  function action(name) {
    state.actions.push(name);
  }

  function setKey(code, down, ev) {
    const k = code.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'space', 'w', 'a', 's', 'd'].includes(k)) {
      if (ev && ev.preventDefault) ev.preventDefault();
    }
    switch (k) {
      case 'arrowup': case 'w': state.up = down; break;
      case 'arrowdown': case 's': state.down = down; break;
      case 'arrowleft': case 'a': state.left = down; break;
      case 'arrowright': case 'd': state.right = down; break;
      case 'space':
        if (down && !state.space) { state.nitro = true; }
        state.space = down;
        break;
      case 'p': if (down) action('pause'); break;
      case 'r': if (down) action('restart'); break;
      case 'm': if (down) action('mute'); break;
      case 'enter': if (down) action('confirm'); break;
      default: break;
    }
    state.steer = (state.right ? 1 : 0) - (state.left ? 1 : 0);
    state.throttle = state.up ? 1 : 0;
    state.brake = state.down ? 1 : 0;
  }

  function init() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'space'].includes(e.key.toLowerCase()) && e.preventDefault) e.preventDefault();
        return;
      }
      setKey(e.key, true, e);
      if (DG.Audio) DG.Audio.unlock();
    }, { passive: false });
    window.addEventListener('keyup', (e) => setKey(e.key, false, e));
    window.addEventListener('blur', () => {
      state.up = state.down = state.left = state.right = state.space = false;
      state.steer = state.throttle = state.brake = 0;
    });
    window.addEventListener('pointerdown', () => {
      if (DG.Audio) DG.Audio.unlock();
      action('confirm');
    });
  }

  function consume() {
    return state.actions.splice(0, state.actions.length);
  }

  return { state, init, consume };
})();
