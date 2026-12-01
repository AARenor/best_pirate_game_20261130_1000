// Silhouettes. The schooner, the lateen, and the far square-rigger do not share a shape.

export function makeEnemies() {
  return [
    {
      id: 'nun',
      name: 'Cobalt Nun',
      x: 2410,
      y: 2240,
      heading: 200,
      hull: 6,
      maxHull: 6,
      speed: 28,
      kind: 'lateen',
      horizon: false,
      reload: 3.2,
      struck: false,
    },
    {
      id: 'ketch',
      name: 'Ash Ketch',
      x: 2280,
      y: 2520,
      heading: 190,
      hull: 8,
      maxHull: 8,
      speed: 16,
      kind: 'square',
      horizon: true,
      reload: 99,
      struck: false,
    },
  ];
}

export function drawShipUnderSail(ctx, proj, headingDeg, kind, trim, time) {
  const bob = Math.sin(time * 1.15 + (kind === 'player' ? 0 : 1.2)) * (kind === 'player' ? 5 : 3);
  const face = Math.cos(headingDeg * Math.PI / 180) >= 0 ? 1 : -1;
  const base = kind === 'player' ? 1.72 : kind === 'lateen' ? 1.38 : Math.max(0.72, proj.scale);
  ctx.save();
  ctx.translate(proj.sx, proj.sy + bob);
  ctx.scale(base * face, base);
  if (kind === 'player') drawSchooner(ctx, trim, time);
  else if (kind === 'lateen') drawLateen(ctx);
  else drawSquareRig(ctx);
  ctx.restore();
}

function drawSchooner(ctx, trim, time) {
  const billow = 7 + trim * 16 + Math.sin(time * 1.6) * 1.5;
  ctx.fillStyle = 'rgba(4, 16, 18, 0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 22, 86, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3428';
  ctx.beginPath();
  ctx.moveTo(-82, 1);
  ctx.quadraticCurveTo(-74, 24, -8, 21);
  ctx.lineTo(72, 14);
  ctx.quadraticCurveTo(102, 8, 86, -4);
  ctx.lineTo(-64, -10);
  ctx.quadraticCurveTo(-92, -8, -82, 1);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1a120e';
  ctx.stroke();
  ctx.strokeStyle = '#c46a38';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-66, 7);
  ctx.quadraticCurveTo(10, 12, 74, 3);
  ctx.stroke();
  ctx.fillStyle = '#140e0c';
  for (let i = 0; i < 6; i += 1) ctx.fillRect(-42 + i * 16, 9, 8, 6);
  ctx.strokeStyle = '#2a1c14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(-12, -98);
  ctx.moveTo(30, -6);
  ctx.lineTo(30, -74);
  ctx.stroke();
  ctx.fillStyle = '#f3eee4';
  ctx.strokeStyle = '#5c4030';
  ctx.lineWidth = 1.6;
  sailSheet(ctx, -12, -12, -14, -92, 16 + billow, -84, 12, -8);
  sailSheet(ctx, 30, -8, 28, -68, 50 + billow * 0.7, -62, 42, -4);
  ctx.beginPath();
  ctx.moveTo(80, -2);
  ctx.lineTo(118, -6);
  ctx.lineTo(34, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6a503c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, -2);
  ctx.lineTo(122, -6);
  ctx.stroke();
  ctx.fillStyle = '#c46a38';
  ctx.beginPath();
  ctx.moveTo(-12, -98);
  ctx.lineTo(18, -88);
  ctx.lineTo(-12, -78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fd9b0';
  ctx.beginPath();
  ctx.arc(92, -6, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLateen(ctx) {
  ctx.fillStyle = 'rgba(4, 16, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(8, 16, 62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#161311';
  ctx.beginPath();
  ctx.moveTo(-58, 3);
  ctx.quadraticCurveTo(-48, 16, 18, 13);
  ctx.lineTo(78, 5);
  ctx.quadraticCurveTo(90, 0, 68, -6);
  ctx.lineTo(-44, -6);
  ctx.quadraticCurveTo(-66, -4, -58, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c46a38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, 4);
  ctx.lineTo(64, 1);
  ctx.stroke();
  ctx.fillStyle = '#2450c4';
  ctx.strokeStyle = '#0e2248';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(10, -108);
  ctx.lineTo(62, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e7d3a8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(14, -106);
  ctx.stroke();
  ctx.fillStyle = '#d7e27a';
  ctx.beginPath();
  ctx.moveTo(10, -108);
  ctx.lineTo(28, -98);
  ctx.lineTo(10, -90);
  ctx.fill();
}

function drawSquareRig(ctx) {
  ctx.fillStyle = '#2a2622';
  ctx.beginPath();
  ctx.moveTo(-28, 2);
  ctx.lineTo(26, 9);
  ctx.lineTo(32, 0);
  ctx.lineTo(24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1a1612';
  ctx.stroke();
  ctx.fillStyle = '#d4cfc4';
  ctx.strokeStyle = '#3a342c';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i += 1) {
    const y = -16 - i * 16;
    ctx.fillRect(-12, y, 26, 12);
    ctx.strokeRect(-12, y, 26, 12);
  }
  ctx.strokeStyle = '#2a221c';
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(1, -64);
  ctx.stroke();
}

function sailSheet(ctx, x0, y0, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + 6, (y1 + y2) / 2, x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawEnemySailOnHorizon(ctx, label, x, y) {
  plate(ctx, label, x, y, 22);
}

export function plate(ctx, text, x, y, size) {
  ctx.save();
  ctx.font = `700 ${size}px Georgia, "Iowan Old Style", serif`;
  const width = ctx.measureText(text).width + 22;
  const height = size + 14;
  ctx.translate(x, y);
  roundRect(ctx, -width / 2, -height / 2, width, height, 4);
  ctx.fillStyle = 'rgba(12, 10, 8, 0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c47a45';
  ctx.stroke();
  ctx.fillStyle = '#f6edd8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
