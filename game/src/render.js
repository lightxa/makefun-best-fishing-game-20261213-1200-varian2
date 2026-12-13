// Painting Starfall Trench: a night boat over a glowing trench cross-section.
// All art is procedural canvas work, shaded by how deep the camera has sunk.

import { VIEW, SURFACE_Y, zoneAt } from './data.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(3, 22, 40, ${alpha})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, size = 16, color = '#e0f2fe', align = 'left', weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.14)') {
  ctx.save();
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, frac)) * w;
  if (filled > 2) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, filled, h, h / 2);
    ctx.fill();
  }
  ctx.restore();
}

// Deterministic pseudo-random from an integer, for stable scenery.
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSkyAndBoat(ctx, t, boatX, rodTipX, rodTipY, lineTo) {
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, '#071a33');
  sky.addColorStop(0.75, '#0d3357');
  sky.addColorStop(1, '#155e86');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, SURFACE_Y);
  // Stars and a low moon.
  for (let i = 0; i < 90; i++) {
    const sx = hash(i * 3 + 1) * VIEW.w;
    const sy = hash(i * 7 + 2) * (SURFACE_Y - 26);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillStyle = `rgba(224, 242, 254, ${0.75 * tw})`;
    ctx.fillRect(sx, sy, hash(i) > 0.85 ? 2.4 : 1.4, 1.4);
  }
  ctx.save();
  ctx.fillStyle = '#fef9c3';
  ctx.shadowColor = '#fde68a';
  ctx.shadowBlur = 34;
  ctx.beginPath();
  ctx.arc(1128, 46, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(217, 199, 140, 0.5)';
  ctx.beginPath(); ctx.arc(1118, 40, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1138, 56, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The little research boat, bobbing, lamp swinging over the trench.
  const bob = Math.sin(t * 1.3) * 3;
  const y = SURFACE_Y - 16 + bob;
  ctx.save();
  ctx.translate(boatX, y);
  ctx.rotate(Math.sin(t * 1.3 + 0.6) * 0.02);
  ctx.fillStyle = '#7c3f21';
  ctx.beginPath();
  ctx.moveTo(-86, 0); ctx.lineTo(86, 0); ctx.lineTo(62, 30); ctx.lineTo(-58, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a5a30';
  ctx.fillRect(-86, -8, 172, 10);
  ctx.fillStyle = '#e7e5e4';
  roundRect(ctx, -44, -42, 62, 36, 5); ctx.fill();
  ctx.fillStyle = '#fbbf24';
  roundRect(ctx, -34, -34, 18, 16, 3); ctx.fill();
  roundRect(ctx, -8, -34, 18, 16, 3); ctx.fill();
  ctx.fillStyle = '#44403c';
  ctx.fillRect(28, -58, 7, 52);
  // Angler silhouette with a bent rod.
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(52, -6); ctx.lineTo(50, -34); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(50, -43, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(50, -47, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(50, -49, 14, 4);
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(52, -30);
  ctx.quadraticCurveTo(96, -64, rodTipX - boatX, rodTipY - y);
  ctx.stroke();
  // Swinging deck lamp.
  const swing = Math.sin(t * 1.7) * 8;
  ctx.strokeStyle = 'rgba(15,23,42,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(31, -58); ctx.lineTo(31 + swing, -38); ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(31 + swing, -34, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (lineTo) {
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    ctx.quadraticCurveTo((rodTipX + lineTo.x) / 2 + Math.sin(t * 2) * 6, (rodTipY + lineTo.y) / 2, lineTo.x, lineTo.y);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawWater(ctx, t, cameraDepth, pxPerM) {
  const topZone = zoneAt(cameraDepth);
  const botZone = zoneAt(cameraDepth + (VIEW.h - SURFACE_Y) / pxPerM);
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
  grad.addColorStop(0, topZone.top);
  grad.addColorStop(1, botZone.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);
  // God rays fade out as the camera leaves the sunlit shelf.
  const rayAlpha = Math.max(0, 0.16 - cameraDepth / 900);
  if (rayAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(186, 230, 253, ${rayAlpha})`;
    for (let i = 0; i < 6; i++) {
      const x = 140 + i * 190 + Math.sin(t * 0.4 + i * 2) * 26;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 54, SURFACE_Y);
      ctx.lineTo(x + 150, VIEW.h);
      ctx.lineTo(x + 30, VIEW.h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Surface shimmer.
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.03 + t * 2.4) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  // Depth ruler ticks every 100 m.
  ctx.save();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (let d = 0; d <= 900; d += 100) {
    const y = SURFACE_Y + (d - cameraDepth) * pxPerM;
    if (y < SURFACE_Y + 12 || y > VIEW.h - 6) continue;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.setLineDash([4, 7]);
    ctx.beginPath(); ctx.moveTo(96, y); ctx.lineTo(VIEW.w - 96, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.fillText(`${d} m`, 102, y - 8);
  }
  ctx.restore();
}

export function drawCliffs(ctx, t, cameraDepth, pxPerM) {
  // Rocky trench walls closing in with depth, studded with coral and,
  // in the abyss, fallen star crystals that glow on their own.
  for (const side of [0, 1]) {
    ctx.save();
    ctx.beginPath();
    const steps = 26;
    for (let i = 0; i <= steps; i++) {
      const y = SURFACE_Y + (i / steps) * (VIEW.h - SURFACE_Y);
      const depth = cameraDepth + (y - SURFACE_Y) / pxPerM;
      const inset = 46 + Math.min(120, depth * 0.11) + hash(Math.floor(depth / 55) + side * 40) * 34;
      const x = side === 0 ? inset : VIEW.w - inset;
      if (i === 0) ctx.moveTo(side === 0 ? 0 : VIEW.w, y);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(side === 0 ? 0 : VIEW.w, VIEW.h);
    ctx.closePath();
    const rock = ctx.createLinearGradient(side === 0 ? 0 : VIEW.w, 0, side === 0 ? 190 : VIEW.w - 190, 0);
    rock.addColorStop(0, '#0b1220');
    rock.addColorStop(1, '#1e293b');
    ctx.fillStyle = rock;
    ctx.fill();
    ctx.restore();
  }
  // Coral, anemones and crystals pinned to both walls.
  for (let i = 0; i < 46; i++) {
    const depth = Math.floor(hash(i * 13 + 5) * 900);
    const y = SURFACE_Y + (depth - cameraDepth) * pxPerM;
    if (y < SURFACE_Y + 8 || y > VIEW.h - 8) continue;
    const side = i % 2;
    const inset = 52 + Math.min(120, depth * 0.11) + hash(Math.floor(depth / 55) + side * 40) * 34;
    const x = side === 0 ? inset - 6 : VIEW.w - inset + 6;
    const dir = side === 0 ? 1 : -1;
    if (depth > 680) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.7);
      ctx.save();
      ctx.fillStyle = `rgba(253, 224, 71, ${0.75 * pulse})`;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 16 * pulse;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * (10 + hash(i) * 14), y - 5);
      ctx.lineTo(x + dir * 4, y + 8);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      const hues = [330, 16, 265, 160];
      ctx.save();
      ctx.strokeStyle = `hsla(${hues[i % 4]}, 80%, 68%, 0.8)`;
      ctx.fillStyle = `hsla(${hues[i % 4]}, 85%, 76%, 0.9)`;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      for (let b = -2; b <= 2; b++) {
        const sway = Math.sin(t * 1.6 + i * 1.3 + b * 0.9) * 4;
        const tipX = x + dir * (14 + hash(i + b * 3) * 12);
        const tipY = y + b * 6 + sway;
        ctx.beginPath();
        ctx.moveTo(x, y + b * 2);
        ctx.quadraticCurveTo(x + dir * 10, y + b * 5 + sway * 0.5, tipX, tipY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tipX, tipY, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

export function drawFish(ctx, x, y, species, dir, t, scale = 1, hooked = false) {
  const len = species.size * scale;
  const wig = Math.sin(t * (hooked ? 13 : 6) + x * 0.02) * (hooked ? 0.22 : 0.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wig * 0.5);
  if (species.glow) {
    ctx.shadowColor = species.glow;
    ctx.shadowBlur = 18;
  }
  const body = `hsl(${species.hue}, ${species.sat}%, ${species.light}%)`;
  const dark = `hsl(${species.hue}, ${species.sat}%, ${Math.max(18, species.light - 22)}%)`;
  ctx.fillStyle = body;
  if (species.shape === 'eel') {
    ctx.strokeStyle = body;
    ctx.lineWidth = len * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.55, Math.sin(t * 7 + 2) * len * 0.1);
    ctx.quadraticCurveTo(-len * 0.15, Math.sin(t * 7) * len * 0.16, len * 0.28, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(len * 0.36, 0, len * 0.17, len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const hgt = species.shape === 'round' ? len * 0.52 : len * 0.34;
    // Tail fin sweeping with the swim cycle.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, 0);
    ctx.lineTo(-len * 0.58, -hgt * 0.62 + wig * len * 0.3);
    ctx.lineTo(-len * 0.5, 0);
    ctx.lineTo(-len * 0.58, hgt * 0.62 + wig * len * 0.3);
    ctx.closePath(); ctx.fill();
    // Body.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.46, hgt * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly light and side stripe.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, hgt * 0.18, len * 0.34, hgt * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(2, len * 0.045);
    ctx.beginPath();
    ctx.moveTo(-len * 0.3, -hgt * 0.1);
    ctx.quadraticCurveTo(0, hgt * 0.06, len * 0.34, -hgt * 0.04);
    ctx.stroke();
    // Dorsal fin.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-len * 0.12, -hgt * 0.42);
    ctx.lineTo(len * 0.08, -hgt * 0.78);
    ctx.lineTo(len * 0.2, -hgt * 0.4);
    ctx.closePath(); ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Eye and mouth; deep fish carry a row of light organs.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(len * 0.3, -len * 0.05, Math.max(2.4, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.315, -len * 0.065, Math.max(1, len * 0.016), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.42, len * 0.03, len * 0.07, 0.4, 2.2); ctx.stroke();
  if (species.glow) {
    ctx.fillStyle = species.glow;
    for (let i = 0; i < 5; i++) {
      const px = -len * 0.28 + i * len * 0.15;
      const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.3 + x * 0.01);
      ctx.globalAlpha = pulse;
      ctx.beginPath(); ctx.arc(px, len * 0.1, Math.max(1.8, len * 0.032), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawJelly(ctx, x, y, t, scale = 1) {
  const pulse = 1 + Math.sin(t * 2.6 + x * 0.05) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * pulse, scale / pulse);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.5)';
  ctx.shadowColor = '#f472b6';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, 24, Math.PI, 0);
  ctx.quadraticCurveTo(14, 12, 0, 8);
  ctx.quadraticCurveTo(-14, 12, -24, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(249, 168, 212, 0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9, 8);
    ctx.bezierCurveTo(i * 9 + Math.sin(t * 3 + i) * 7, 26, i * 9 - Math.sin(t * 3 + i) * 7, 42, i * 10, 58);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLure(ctx, x, y, t, lampRadius, darkness) {
  // Lamp halo first: in the deep it is the only honest light source.
  if (darkness > 0.03) {
    const halo = ctx.createRadialGradient(x, y, 6, x, y, lampRadius);
    halo.addColorStop(0, `rgba(254, 240, 138, ${0.34 * darkness})`);
    halo.addColorStop(0.55, `rgba(125, 211, 252, ${0.13 * darkness})`);
    halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, lampRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 4) * 0.35);
  ctx.shadowColor = '#fde047';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.moveTo(-11, 0); ctx.lineTo(-22, -8); ctx.lineTo(-20, 0); ctx.lineTo(-22, 8);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(6, -2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(2, 9, 6, 0.2, Math.PI * 1.25);
  ctx.stroke();
  ctx.restore();
}
