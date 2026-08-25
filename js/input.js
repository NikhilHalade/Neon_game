// Normalizes keyboard / mouse / touch into abstract action callbacks.
// Gameplay code never touches DOM events directly.

export class InputManager {
  constructor() {
    this._jumpListeners = [];
    this._dashListeners = [];
    this._pauseListeners = [];
    this._debugToggleListeners = [];
    this._bound = false;
  }

  onJump(callback) {
    this._jumpListeners.push(callback);
  }

  onDash(callback) {
    this._dashListeners.push(callback);
  }

  onPauseToggle(callback) {
    this._pauseListeners.push(callback);
  }

  onDebugToggle(callback) {
    this._debugToggleListeners.push(callback);
  }

  _fireJump() {
    for (const cb of this._jumpListeners) cb();
  }

  _fireDash() {
    for (const cb of this._dashListeners) cb();
  }

  _firePause() {
    for (const cb of this._pauseListeners) cb();
  }

  _fireDebugToggle() {
    for (const cb of this._debugToggleListeners) cb();
  }

  bind(touchZoneEl, dashButtonEl) {
    if (this._bound) return;
    this._bound = true;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!e.repeat) this._fireJump();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        e.preventDefault();
        if (!e.repeat) this._fireDash();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        this._firePause();
      } else if (e.code === 'Backquote') {
        this._fireDebugToggle();
      }
    });

    // Mouse click on the play area = jump (desktop).
    touchZoneEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this._fireJump();
    });

    // Touch on the play area = jump. preventDefault stops the
    // synthetic mousedown that would otherwise double-fire.
    touchZoneEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this._fireJump();
      },
      { passive: false }
    );

    // Dedicated dash button (mobile). stopPropagation so a tap on it
    // doesn't also register as a jump tap on the zone underneath.
    if (dashButtonEl) {
      dashButtonEl.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._fireDash();
        },
        { passive: false }
      );
      dashButtonEl.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._fireDash();
      });
    }
  }
}
