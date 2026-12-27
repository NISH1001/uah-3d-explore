// What stands on the two desks of the shared office. Token: one very large screen, an upright one to the right of it, a tablet, and room on the left for the laptop he brings along
// (src/satchel.js). Nexus: a laptop and nothing else. Returned are the places to draw on (src/screens.js). Seen from the chair: x to the right, z towards you, y up from the desk.
import * as THREE from 'three';
const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export function deskGear(own) {
  return (group, x, y, z, r) => {
    const g = new THREE.Group(), T = r + Math.PI, faces = [], dark = mat(0x1b1c1f, .55), alu = mat(0x8f9297, .35, .7), keys = mat(0x101114, .7); g.position.set(x, y, z); g.rotation.y = T; group.add(g);
    const box = (p, m, w, h, d, a, b, c) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(a, b, c); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const face = (a, b, c, f, w, h, more) => { const lx = a + Math.sin(f) * .0135, lz = c + Math.cos(f) * .0135; faces.push([x + lx * Math.cos(T) + lz * Math.sin(T), y + b, z - lx * Math.sin(T) + lz * Math.cos(T), { w, h, u: [Math.cos(T + f), -Math.sin(T + f)], ...more }]); };
    const stand = (a, b, c, f, w, h, foot, more) => { const p = new THREE.Group(); p.position.set(a, 0, c); p.rotation.y = f; g.add(p); box(p, dark, w + .02, h + .022, .022, 0, b, 0); box(p, dark, .07, b, .035, 0, b / 2, -.03); box(p, alu, foot, .01, .2, 0, .005, -.03); face(a, b, c, f, w, h, more); };
    if (own === 'token') {
      stand(0, .4, -.2, 0, .96, .56, .34); stand(.72, .4, -.1, -.42, .34, .58, .22, { tall: true }); box(g, keys, .42, .015, .13, 0, .0075, .17); box(g, keys, .06, .025, .1, .3, .0125, .17);
      const pad = new THREE.Group(); pad.position.set(.5, 0, .19); pad.rotation.y = -.25; g.add(pad); box(pad, alu, .178, .006, .248, 0, .003, 0); const c = document.createElement('canvas'); c.width = 178; c.height = 248; const q = c.getContext('2d'), k = q.createLinearGradient(0, 0, 178, 248); k.addColorStop(0, '#2c5b8f'); k.addColorStop(1, '#8a4f7d'); q.fillStyle = k; q.fillRect(0, 0, 178, 248); q.fillStyle = '#ffffffd0'; q.textAlign = 'center'; q.font = '300 40px Helvetica, Arial, sans-serif'; q.fillText('9:20', 89, 70); for (let i = 0; i < 4; i++) { q.fillStyle = ['#ffffff90', '#ffd84a', '#6fe3ff', '#8df58a'][i]; q.fillRect(20 + i * 37, 200, 27, 27); }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(.164, .234).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .7, roughness: .25 })); s.position.y = .0066; pad.add(s); const pen = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .16, 8).rotateX(Math.PI / 2), mat(0xf2f2f0, .5)); pen.position.set(.106, .0055, 0); pen.castShadow = true; pad.add(pen);
    } else {
      const lean = .3, lap = new THREE.Group(), lid = new THREE.Group(); lap.position.set(0, 0, .1); g.add(lap); box(lap, alu, .312, .014, .22, 0, .007, 0); box(lap, keys, .27, .002, .1, 0, .0145, -.035); box(lap, dark, .11, .001, .065, 0, .0142, .064); lid.position.set(0, .015, -.11); lid.rotation.x = -lean; lap.add(lid); box(lid, alu, .312, .212, .006, 0, .106, 0); box(lid, dark, .306, .206, .003, 0, .106, .004);
      const m = .108; face(0, .015 + m * Math.cos(lean), -.01 - m * Math.sin(lean) - .0065, 0, .296, .188, { lean });
    }
    return faces;
  };
}
