// Generates assets/lottie/burst.json: expanding neon rings + sparks used in level-up celebrations.
import { writeFileSync } from 'node:fs';

const ease = (n) => ({ i: { x: Array(n).fill(0.2), y: Array(n).fill(1) }, o: { x: Array(n).fill(0.6), y: Array(n).fill(0) } });
const kf = (t0, v0, t1, v1) => ({ a: 1, k: [{ t: t0, s: v0, ...ease(v0.length) }, { t: t1, s: v1 }] });
const st = (v) => ({ a: 0, k: v });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1);
const tr = { ty: 'tr', p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100) };

const layer = (ind, ks, shapes) => ({ ddd: 0, ind, ty: 4, nm: `l${ind}`, sr: 1, ks, ao: 0, shapes, ip: 0, op: 90, st: 0, bm: 0 });

const layers = [];
const ringColors = ['#FFD452', '#FF4DDB', '#48DBFB'];
ringColors.forEach((c, i) => {
  const d = i * 8;
  layers.push(layer(layers.length + 1, {
    o: kf(d, [100], d + 50, [0]), r: st(0), p: st([250, 250, 0]), a: st([0, 0, 0]), s: kf(d, [0, 0, 100], d + 50, [100, 100, 100]),
  }, [{ ty: 'gr', nm: 'g', it: [
    { ty: 'el', nm: 'e', p: st([0, 0]), s: st([440, 440]) },
    { ty: 'st', nm: 's', c: st(rgb(c)), o: st(100), w: st(14 - i * 3), lc: 2, lj: 2 },
    tr,
  ] }]));
});
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2, r = 210;
  const c = ringColors[i % 3];
  layers.push(layer(layers.length + 1, {
    o: kf(10, [100], 60, [0]), r: st(0), a: st([0, 0, 0]), s: st([100, 100, 100]),
    p: kf(0, [250, 250, 0], 55, [250 + Math.cos(a) * r, 250 + Math.sin(a) * r, 0]),
  }, [{ ty: 'gr', nm: 'g', it: [
    { ty: 'el', nm: 'e', p: st([0, 0]), s: st([18, 18]) },
    { ty: 'fl', nm: 'f', c: st(rgb(c)), o: st(100), r: 1 },
    tr,
  ] }]));
}

const anim = { v: '5.7.4', fr: 60, ip: 0, op: 90, w: 500, h: 500, nm: 'burst', ddd: 0, assets: [], layers };
writeFileSync(new URL('../assets/lottie/burst.json', import.meta.url), JSON.stringify(anim));
console.log('wrote burst.json with', layers.length, 'layers');
