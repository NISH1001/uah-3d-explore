// Nobody at the controls: after five minutes without mouse, keys or touch the game pauses, and nobody asks the chat service anything until you are back.
export class Idle {
  // o: chat, driven() does a car drive one somewhere by itself, playing(), paused(), open() something you type or read in is open, pause(), say(text, seconds)
  constructor(o) {
    Object.assign(this, o); this.limit = 300; this.warn = 20; this.at = performance.now(); this.away = false; this.told = false;
    const here = e => { if (!e.isTrusted || e.type === 'mousemove' && !e.movementX && !e.movementY) return; this.at = performance.now(); this.told = this.away = false; };
    for (const k of ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'touchmove']) addEventListener(k, here, { capture: true, passive: true });
    this.chat.asleep = () => this.away || this.paused() || document.hidden; setInterval(() => this.look(), 1000);
  }
  look() {
    if (!this.playing() || this.paused() || document.hidden) return; if (this.driven?.()) { this.at = performance.now(); this.told = this.away = false; return; }      // the five minutes begin when one has arrived
    const left = this.limit - (performance.now() - this.at) / 1000;
    if (left > this.warn) return; if (left > 0) { if (!this.told) { this.told = true; this.say('Still there? The game pauses in a moment.', Math.min(this.warn, 10)); } return; }
    this.away = true; if (!this.open()) this.pause();      // with a phone, a map or the computer open only the chat service rests: those have their own way out
  }
}
