// input.js — keyboard and mouse state for the game.
// The rest of the game reads plain booleans from here; screens register
// clickable buttons (see ui.js) and main.js routes clicks to them.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.dash = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicks = [];        // queued {x, y} in canvas coordinates
    this.pressed = new Set(); // one-frame key presses, by action name
    this._down = new Set();

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this._down.add(e.code);
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = true; this.pressed.add('left'); break;
        case 'ArrowRight': case 'KeyD': this.right = true; this.pressed.add('right'); break;
        case 'ArrowUp': case 'KeyW': case 'Space': this.up = true; this.pressed.add('jump'); e.preventDefault(); break;
        case 'ArrowDown': case 'KeyS': this.down = true; this.pressed.add('down'); break;
        case 'ShiftLeft': case 'ShiftRight': this.dash = true; this.pressed.add('dash'); break;
        case 'Enter': this.pressed.add('confirm'); break;
        case 'KeyR': this.pressed.add('restart'); break;
        case 'KeyP': case 'Escape': this.pressed.add('pause'); break;
        case 'KeyM': this.pressed.add('mute'); break;
      }
    });
    window.addEventListener('keyup', (e) => {
      this._down.delete(e.code);
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = this._down.has('ArrowLeft') || this._down.has('KeyA'); break;
        case 'ArrowRight': case 'KeyD': this.right = this._down.has('ArrowRight') || this._down.has('KeyD'); break;
        case 'ArrowUp': case 'KeyW': case 'Space': this.up = this._down.has('ArrowUp') || this._down.has('KeyW') || this._down.has('Space'); break;
        case 'ArrowDown': case 'KeyS': this.down = this._down.has('ArrowDown') || this._down.has('KeyS'); break;
        case 'ShiftLeft': case 'ShiftRight': this.dash = this._down.has('ShiftLeft') || this._down.has('ShiftRight'); break;
      }
    });
    canvas.addEventListener('mousemove', (e) => {
      const p = this._toCanvas(canvas, e);
      this.mouseX = p.x; this.mouseY = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = this._toCanvas(canvas, e);
      this.clicks.push(p);
    });
    canvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      if (t) this.clicks.push(this._toCanvas(canvas, t));
      e.preventDefault();
    }, { passive: false });
  }

  _toCanvas(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  // Called by main.js at the end of every frame.
  endFrame() {
    this.pressed.clear();
    this.clicks.length = 0;
  }
}
