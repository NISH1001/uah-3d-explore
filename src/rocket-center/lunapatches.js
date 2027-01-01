// The patches on Luna's suit and her name plate, sewn from our own drawings. One picture of 1024 by 512 that matches the places the model gives them (tools/build_luna.py).
const TAU = Math.PI * 2;
export function drawPatches(c) {
    c.clearRect(0, 0, 1024, 512);
    const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    const poly = (p, f, s, w = 2) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
    const star = (x, y, r, f = '#fdf6e2') => poly(Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - TAU / 4, q = i % 2 ? r * .42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), f);
    const arc = (x, y, rx, ry, turn, s, w, a = 0, b = TAU) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, turn, a, b); c.stroke(); };
    // a round patch with a sewn edge: the threads go across it
    const edge = (path, col, dark) => { c.save(); c.lineWidth = 13; c.strokeStyle = col; path(); c.stroke(); c.setLineDash([2.2, 2.6]); c.strokeStyle = dark; c.globalAlpha = .45; path(); c.stroke(); c.restore(); };
    const round = (x, y, r, fill, col, dark, art) => { const p = (q = r) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }; c.save(); p(); c.clip(); c.fillStyle = fill; c.fillRect(x - r, y - r, r * 2, r * 2); art(); c.restore(); edge(() => p(r - 6), col, dark); };
    const rocket = (x, y, s, turn) => {
        c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); poly([[-9, 42], [0, 74], [9, 42]], '#f59b2b'); poly([[-5, 42], [0, 60], [5, 42]], '#ffe08a'); poly([[-12, 12], [-25, 42], [-10, 38]], '#c8352f'); poly([[12, 12], [25, 42], [10, 38]], '#c8352f');
        c.beginPath(); c.moveTo(0, -56); c.bezierCurveTo(20, -30, 14, 20, 11, 42); c.lineTo(-11, 42); c.bezierCurveTo(-14, 20, -20, -30, 0, -56); c.fillStyle = '#f5f5f2'; c.fill(); c.strokeStyle = '#6d7686'; c.lineWidth = 2; c.stroke(); dot(0, -16, 7, '#6d7686'); dot(0, -16, 5, '#2f6fc4'); c.fillStyle = '#20262f'; c.fillRect(-12, 14, 24, 6); c.restore();
    };
    // the chest: somebody in a space suit, waving, over a blue world
    round(128, 127, 122, '#16213f', '#d9a63a', '#7c5713', () => {
        for (const [x, y, r] of [[50, 70, 7], [200, 62, 8], [214, 128, 5], [40, 128, 5], [92, 34, 5], [170, 30, 4]]) star(x, y, r);
        dot(128, 318, 145, '#2c78c9'); arc(128, 318, 145, 145, 0, '#a9d6f2', 5); c.fillStyle = '#5fa85a'; c.beginPath(); c.ellipse(86, 214, 30, 11, -.35, 0, TAU); c.fill(); c.beginPath(); c.ellipse(168, 208, 24, 9, .4, 0, TAU); c.fill();
        c.lineCap = 'round'; c.strokeStyle = '#dfe3e8'; c.lineWidth = 21; for (const p of [[[102, 120], [76, 92], [70, 66]], [[154, 120], [176, 142], [170, 164]], [[116, 168], [108, 200]], [[140, 168], [150, 200]]]) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
        c.fillStyle = '#f4f5f6'; c.beginPath(); c.roundRect(100, 100, 56, 76, 18); c.fill(); dot(128, 80, 35, '#f4f5f6'); c.fillStyle = '#27344f'; c.beginPath(); c.ellipse(128, 82, 25, 21, 0, 0, TAU); c.fill(); arc(122, 76, 14, 10, -.4, '#9fc4e6', 4, 3.3, 4.8); c.fillStyle = '#c8352f'; c.fillRect(112, 124, 14, 9); c.fillStyle = '#2f6fc4'; c.fillRect(130, 124, 14, 9); c.fillStyle = '#8a93a0'; c.fillRect(112, 140, 32, 5);
    });
    // two small pins
    round(64, 322, 57, '#f4f0e4', '#b9262c', '#5f1013', () => { rocket(64, 318, .62, .35); });
    round(192, 322, 57, '#1d2c58', '#d9dde2', '#747b86', () => { star(192, 320, 32, '#e9b53c'); });
    // the shield
    const shield = () => { c.beginPath(); c.moveTo(272, 22); c.quadraticCurveTo(328, 34, 384, 12); c.quadraticCurveTo(440, 34, 496, 22); c.quadraticCurveTo(508, 176, 384, 242); c.quadraticCurveTo(260, 176, 272, 22); c.closePath(); };
    c.save(); shield(); c.clip(); const g = c.createLinearGradient(0, 10, 0, 242); g.addColorStop(0, '#1a2a5c'); g.addColorStop(1, '#3f79c6'); c.fillStyle = g; c.fillRect(256, 0, 256, 256); dot(450, 74, 24, '#e8e4d6'); dot(442, 68, 5, '#c9c4b2'); dot(457, 82, 4, '#c9c4b2'); for (const [x, y, r] of [[312, 64, 8], [330, 112, 6], [438, 130, 7], [306, 150, 5]]) star(x, y, r); arc(384, 134, 104, 34, -.38, '#e5574b', 7); rocket(384, 118, 1.15, .38); c.restore(); edge(shield, '#c8ccd2', '#6b7280');
    // the name
    c.fillStyle = '#15171c'; c.beginPath(); c.roundRect(262, 260, 500, 121, 12); c.fill(); c.strokeStyle = '#c9ccd2'; c.lineWidth = 5; c.setLineDash([9, 5]); c.beginPath(); c.roundRect(271, 269, 482, 103, 8); c.stroke(); c.setLineDash([]); c.fillStyle = '#eceef1'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 62px Arial, sans-serif'; c.fillText('LUNA J.', 512, 324, 440);
    // the left sleeve: a station over the world, and a small galaxy
    round(640, 127, 122, '#f2f3f4', '#24408f', '#0f1d47', () => {
        dot(640, 300, 120, '#2c78c9'); arc(640, 300, 120, 120, 0, '#8fc7ea', 6); c.save(); c.translate(640, 112); c.rotate(-.25); c.fillStyle = '#4b5563'; c.fillRect(-84, -4, 168, 8); for (const x of [-82, -54, 32, 60]) for (const y of [-46, 8]) { c.fillStyle = '#2b4fa3'; c.fillRect(x, y, 22, 38); c.strokeStyle = '#d8a73f'; c.lineWidth = 2; c.strokeRect(x, y, 22, 38); c.beginPath(); c.moveTo(x + 11, y); c.lineTo(x + 11, y + 38); c.stroke(); } c.fillStyle = '#c9ced6'; c.strokeStyle = '#4b5563'; c.beginPath(); c.roundRect(-15, -34, 30, 68, 10); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-30, -10, 60, 20, 8); c.fill(); c.stroke(); c.restore(); star(560, 70, 10, '#d8a73f'); star(722, 76, 8, '#d8a73f');
    });
    round(896, 127, 122, '#f2f3f4', '#b9262c', '#5f1013', () => { dot(896, 127, 84, '#1a2750'); for (let i = 0; i < 4; i++) arc(896, 127, 20 + i * 17, 9 + i * 8, -.5, i % 2 ? '#8fb8ec' : '#e9dcb8', 5, .6 + i, 4.6 + i); dot(896, 127, 11, '#fff3cf'); star(852, 84, 8); star(944, 168, 8); star(934, 78, 6); });
    // the right sleeve: three stars over a road into the sky
    const flag = () => { c.beginPath(); c.roundRect(782, 268, 228, 232, 30); }; c.save(); flag(); c.clip(); c.fillStyle = '#b9262c'; c.fillRect(772, 258, 248, 254); poly([[772, 512], [1020, 512], [940, 330], [852, 330]], '#1a2a5c'); poly([[880, 512], [912, 512], [899, 330], [893, 330]], '#f2f3f4'); star(896, 318, 25); star(834, 350, 17); star(958, 350, 17); c.restore(); edge(flag, '#f2f3f4', '#8b93a0');
}
export function patchPicture(size = 1) { const a = document.createElement('canvas'); a.width = 1024 * size; a.height = 512 * size; const c = a.getContext('2d'); c.scale(size, size); drawPatches(c); return a; }
