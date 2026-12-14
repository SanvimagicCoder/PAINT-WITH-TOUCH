const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let w, h, cx, cy;
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
  cx = w / 2;
  cy = h / 2;
}
window.addEventListener('resize', resize);
resize();

let progress = 0;
let time = 0;
let rotY = 0;
let rotX = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('mousedown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  rotY += (e.clientX - lastX) * 0.008;
  rotX = Math.max(-0.5, Math.min(0.6, rotX + (e.clientY - lastY) * 0.005));
  lastX = e.clientX;
  lastY = e.clientY;
});

canvas.addEventListener('touchstart', (e) => { dragging = true; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; });
window.addEventListener('touchend', () => { dragging = false; });
window.addEventListener('touchmove', (e) => {
  if (!dragging) return;
  rotY += (e.touches[0].clientX - lastX) * 0.01;
  rotX = Math.max(-0.5, Math.min(0.6, rotX + (e.touches[0].clientY - lastY) * 0.006));
  lastX = e.touches[0].clientX;
  lastY = e.touches[0].clientY;
});

document.getElementById('replayBtn').addEventListener('click', () => { progress = 0; });

function rot3D(x, y, z, rx, ry, rz) {
  let x1 = x * Math.cos(rz) - y * Math.sin(rz);
  let y1 = x * Math.sin(rz) + y * Math.cos(rz);
  let y2 = y1 * Math.cos(rx) - z * Math.sin(rx);
  let z2 = y1 * Math.sin(rx) + z * Math.cos(rx);
  let x3 = x1 * Math.cos(ry) + z2 * Math.sin(ry);
  let z3 = -x1 * Math.sin(ry) + z2 * Math.cos(ry);
  return { x: x3, y: y2, z: z3 };
}

function project(x, y, z) {
  const p = rot3D(x, y, z, rotX, rotY, 0);
  const scale = 520 / (500 + p.z);
  const fit = Math.min(1, Math.min(w / 460, h / 600));
  return { x: cx + p.x * scale * fit, y: cy + p.y * scale * fit, z: p.z, s: scale * fit };
}

const floatingPetals = Array.from({ length: 28 }, () => ({
  x: (Math.random() - 0.5) * 420,
  y: (Math.random() - 0.5) * 520,
  z: (Math.random() - 0.5) * 300,
  hue: [335, 210, 42, 35][Math.floor(Math.random() * 4)],
  speed: Math.random() * 0.6 + 0.3,
  phase: Math.random() * Math.PI * 2
}));


const lilies = [
  { x: 0,    y: -115, z: 0,  rx: 1.28, ry: 0,     rz: 0,     hue: 35,  sat: 30,  light: 78, delay: 0.15, sc: 1.05 }, // Top White-Cream Lily
  { x: -105, y: -35,  z: 20, rx: 1.32, ry: -0.25, rz: -0.35, hue: 332, sat: 95,  light: 48, delay: 0.25, sc: 0.98 }, // Left Pink Lily
  { x: 105,  y: -30,  z: 15, rx: 1.32, ry: 0.25,  rz: 0.35,  hue: 215, sat: 98,  light: 50, delay: 0.35, sc: 0.98 }, // Right Blue Lily
  { x: 0,    y: 35,   z: 55, rx: 1.42, ry: 0,     rz: 0,     hue: 40,  sat: 100, light: 48, delay: 0.45, sc: 1.02 }  // Bottom Golden Lily
];

function animate() {
  requestAnimationFrame(animate);
  time += 0.02;
  if (progress < 1) progress += 0.0055;
  if (!dragging) rotY = Math.sin(time * 0.5) * 0.38;

  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';

  const dots = [];
  const floatY = Math.sin(time * 1.4) * 6;
  const tieY = 132 + floatY;

  // 1. Floating Glowing Petals
  floatingPetals.forEach((fp) => {
    fp.y -= fp.speed;
    if (fp.y < -260) fp.y = 260;
    const fx = fp.x + Math.sin(time + fp.phase) * 18;
    for (let k = -2; k <= 2; k++) {
      const p = project(fx + k * 2.5, fp.y, fp.z + Math.cos(time + fp.phase) * 10);
      dots.push({ x: p.x, y: p.y, z: p.z, r: (3.2 - Math.abs(k) * 0.6) * p.s, c: `hsla(${fp.hue}, 90%, 62%, 0.65)` });
    }
  });

  // 2. Stems & Leaves
  const stemP = Math.min(1, progress / 0.35);
  lilies.forEach((f) => {
    const ty = f.y + floatY;
    for (let i = 0; i <= Math.floor(55 * stemP); i++) {
      const t = i / 55;
      const p = project(f.x * (0.12 + 0.88 * Math.pow(t, 0.85)), tieY + (ty - tieY) * t, f.z * t - 10);
      dots.push({ x: p.x, y: p.y, z: p.z, r: 2.0 * p.s, c: `hsla(135, 75%, ${34 + t * 22}%, 0.85)` });
    }
    for (let i = 0; i <= Math.floor(26 * stemP); i++) {
      const t = i / 26;
      const p = project(f.x * 0.12 - f.x * 0.25 * t, tieY + t * 85, -f.z * 0.2 * t - 10);
      dots.push({ x: p.x, y: p.y, z: p.z, r: 1.7 * p.s, c: `hsla(135, 70%, 32%, ${0.75 - t * 0.4})` });
    }
  });

  const leafP = Math.max(0, Math.min(1, (progress - 0.15) / 0.35));
  [-0.75, 0.75, -1.1, 1.1].forEach((ang, idx) => {
    const by = (idx < 2 ? 75 : 22) + floatY;
    for (let i = 0; i <= 20; i++) {
      const u = (i / 20) * leafP;
      const d = u * 85;
      const wid = Math.sin((i / 20) * Math.PI) * 16 * leafP;
      for (let s = -2; s <= 2; s++) {
        const p = project(Math.sin(ang) * d + Math.cos(ang) * s * wid * 0.5, by - Math.cos(ang) * d + Math.sin(ang) * s * wid * 0.5, (idx % 2 ? 5 : -15));
        dots.push({ x: p.x, y: p.y, z: p.z, r: 1.4 * p.s, c: `hsla(140, 80%, ${36 + u * 22}%, 0.7)` });
      }
    }
  });

  // 3. Red Glowing Ribbon Bow
  const bowP = Math.max(0, Math.min(1, (progress - 0.2) / 0.3));
  if (bowP > 0) {
    [-1, 1].forEach((side) => {
      for (let a = 0; a < Math.PI * 2; a += 0.18) {
        for (let r = 0.3; r <= 1; r += 0.22) {
          const p = project(side * (Math.cos(a) * 26 + 26) * r * bowP, tieY + Math.sin(a) * 18 * r * bowP, 12);
          dots.push({ x: p.x, y: p.y, z: p.z, r: 1.7 * p.s, c: `hsla(348, 92%, ${45 + r * 18}%, 0.85)` });
        }
      }
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * bowP;
        const p = project(side * (t * 42 + Math.sin(t * 5 + time * 2) * 4), tieY + t * 72, 12);
        dots.push({ x: p.x, y: p.y, z: p.z, r: 1.6 * p.s, c: `hsla(348, 90%, 50%, ${0.95 - t * 0.3})` });
      }
    });
  }

  // 4. Four Front-Facing 3D Glowing Particle Lilies
  lilies.forEach((f, idx) => {
    const lp = Math.max(0, Math.min(1, (progress - f.delay) / 0.45));
    if (lp <= 0) return;
    const ease = 1 - Math.pow(1 - lp, 3);

    for (let pIdx = 0; pIdx < 6; pIdx++) {
      const inner = pIdx % 2 === 1;
      const yaw = (pIdx * Math.PI * 2) / 6;
      const tilt = -1.25 + (inner ? 1.35 : 1.52) * ease + Math.sin(time * 2 + idx + pIdx) * 0.03 * ease;
      const len = (inner ? 86 : 95) * f.sc * (0.2 + 0.8 * ease);
      const maxW = (inner ? 24 : 28) * f.sc * ease;

      for (let i = 1; i <= 25; i++) {
        const u = i / 25;
        const zl = u * len;
        const yl = -Math.sin(u * Math.PI * 0.85) * 15 + Math.pow(u, 2.2) * 22;
        const wu = Math.sin(Math.pow(u, 0.75) * Math.PI) * maxW;

        for (let j = -7; j <= 7; j++) {
          const v = j / 7;
          const tilted = rot3D(v * wu, yl - Math.abs(v) * 5, zl, tilt, yaw, 0);
          const oriented = rot3D(tilted.x, tilted.y, tilted.z, f.rx, f.ry, f.rz);
          const p = project(f.x + oriented.x, f.y + floatY + oriented.y, f.z + oriented.z);
          const edge = Math.abs(v) > 0.82 || Math.abs(v) < 0.12;
          const lt = edge ? Math.min(92, f.light + 24) : f.light - (1 - u) * 14;
          dots.push({ x: p.x, y: p.y, z: p.z, r: (edge ? 1.75 : 1.35) * p.s, c: `hsla(${f.hue}, ${f.sat}%, ${lt}%, ${0.55 + u * 0.35})` });
        }
      }
    }

    // Center Stamens facing forward
    if (ease > 0.35) {
      const sp = (ease - 0.35) / 0.65;
      for (let s = 0; s < 5; s++) {
        const ang = (s * Math.PI * 2) / 5 + 0.3;
        for (let k = 1; k <= 8; k++) {
          const t = (k / 8) * sp;
          const o = rot3D(Math.cos(ang) * t * 20, -t * 38, Math.sin(ang) * t * 20, f.rx, f.ry, f.rz);
          const p = project(f.x + o.x, f.y + floatY + o.y, f.z + o.z);
          dots.push({ x: p.x, y: p.y, z: p.z, r: (k === 8 ? 2.8 : 1.2) * p.s, c: k === 8 ? 'rgba(255,250,200,0.9)' : 'rgba(255,205,70,0.65)' });
        }
      }
    }
  });

  dots.sort((a, b) => b.z - a.z);
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    if (d.r <= 0) continue;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = d.c;
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

animate();



// MESSAGE CARD SCROLL ANIMATION

const letterSection = document.getElementById("letterReveal");

if (letterSection) {
  const letterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          letterSection.classList.add("show");
        }
      });
    },
    {
      threshold: 0.25
    }
  );

  letterObserver.observe(letterSection);
}
