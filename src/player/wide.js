// Phones and tablets: the game fills the screen, and a phone turns it sideways. Only a tap may ask for that, so it happens on the start button and on Resume.
// Safari on an iPhone allows neither. There a line on the start screen says what helps, and the game opened from the home screen has no bars round it.
const KEEP = 'full-screen', root = document.documentElement, can = !!root.requestFullscreen && document.fullscreenEnabled !== false, alone = navigator.standalone || matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches;
export class Wide {
  constructor(touch, tip) { this.can = touch && can && !alone; this.phone = Math.min(screen.width, screen.height) < 600; try { this.on = localStorage.getItem(KEEP) !== '0'; } catch { this.on = true; } if (tip) tip.hidden = !touch || can || alone; }
  async enter() { if (!this.can || !this.on) return; try { if (!document.fullscreenElement) await root.requestFullscreen({ navigationUI: 'hide' }); if (this.phone) await screen.orientation?.lock?.('landscape'); } catch { /* the phone says no: the game goes on as it is */ } }
  set(on) { this.on = on; try { localStorage.setItem(KEEP, on ? 1 : 0); } catch { /* asked again next time */ } if (on) return this.enter(); try { screen.orientation?.unlock?.(); } catch { /* never locked */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
}
