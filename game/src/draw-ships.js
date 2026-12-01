// Ship silhouettes. Square, lateen, and lug read apart without a caption.

export function drawShipSilhouettes(ctx, player, foes, screens, bob, heel) {
  for (const item of screens) drawFoe(ctx, item);
  drawWick(ctx, 640, 568 + bob, player.sail, heel);
}

function drawWick(ctx, x, y, sail, heel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heel);
  ctx.scale(1.5, 1.5);
  ctx.strokeStyle = 'rgba(232, 220, 190, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, 48);
  ctx.quadraticCurveTo(-48, 90, -86, 132);
  ctx.moveTo(8, 48);
  ctx.quadraticCurveTo(52, 92, 92, 136);
  ctx.stroke();
  ctx.fillStyle = 'rgba(186, 214, 206, 0.2)';
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(-18, 78);
  ctx.lineTo(18, 78);
  ctx.fill();
  hullPath(ctx, 34, 86);
  ctx.fillStyle = '#140e0c';
  ctx.fill();
  ctx.strokeStyle = '#f3e6c8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(18, -10, 16, 36);
  ctx.lineTo(-16, 36);
  ctx.quadraticCurveTo(-18, -10, 0, -62);
  ctx.fill();
  ctx.fillStyle = '#e6a31e';
  ctx.beginPath();
  ctx.arc(0, 46, 4.5, 0, Math.PI * 2);
  ctx.fill();
  mast(ctx, -8, 4, -158);
  mast(ctx, 10, 16, -128);
  const billow = 0.42 + 0.58 * sail;
  squareSail(ctx, -8, -138, 58 * billow, 34, '#f7f1e4', true);
  squareSail(ctx, -8, -96, 74 * billow, 40, '#f3e6c8', false);
  squareSail(ctx, 10, -108, 50 * billow, 30, '#efe2c8', false);
  squareSail(ctx, 10, -70, 66 * billow, 36, '#f6edd8', false);
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.lineTo(0, -108);
  ctx.stroke();
  ctx.fillStyle = '#f4ead4';
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.lineTo(16 * billow, -96);
  ctx.lineTo(0, -84);
  ctx.fill();
  ctx.fillStyle = '#e24b38';
  ctx.beginPath();
  ctx.moveTo(-8, -158);
  ctx.lineTo(18, -148);
  ctx.lineTo(-8, -138);
  ctx.fill();
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '800 14px "Roboto Condensed", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WICK', 0, 78);
  ctx.restore();
}

function hullPath(ctx, half, length) {
  ctx.beginPath();
  ctx.moveTo(0, -length);
  ctx.lineTo(half, -length * 0.35);
  ctx.lineTo(half * 0.86, length * 0.42);
  ctx.lineTo(0, length * 0.55);
  ctx.lineTo(-half * 0.86, length * 0.42);
  ctx.lineTo(-half, -length * 0.35);
  ctx.closePath();
}

function mast(ctx, x, y, top) {
  ctx.strokeStyle = '#1a120c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top);
  ctx.stroke();
}

function squareSail(ctx, x, y, w, h, color, lamp) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#2a241c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.quadraticCurveTo(x, y + h * 0.55, x + w * 0.5, y + 2);
  ctx.lineTo(x + w * 0.46, y + h);
  ctx.quadraticCurveTo(x, y + h * 0.72, x - w * 0.46, y + h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!lamp) return;
  ctx.fillStyle = '#140e0c';
  ctx.beginPath();
  ctx.arc(x, y + h * 0.48, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6a31e';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.48 - 8);
  ctx.lineTo(x + 4, y + h * 0.48 - 1);
  ctx.lineTo(x - 4, y + h * 0.48 - 1);
  ctx.fill();
}

function drawFoe(ctx, item) {
  const { foe, sx, sy, sailH, listing } = item;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(listing);
  const s = sailH / 96;
  ctx.scale(s, s);
  if (foe.rig === 'lateen') drawLateen(ctx, foe);
  else drawLug(ctx, foe);
  ctx.restore();
  if (foe.id === 'cinnabar') return;
  if (sx < 300 || sx > 980) return;
  tag(ctx, foe.hull <= 0 ? `${foe.name} STRUCK` : `${foe.name} · LUG SAIL`, sx, sy - sailH - 6);
}

function drawLateen(ctx, foe) {
  ctx.fillStyle = foe.hullColor;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(28, 22);
  ctx.lineTo(8, 30);
  ctx.lineTo(-22, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1a120c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(-6, -78);
  ctx.stroke();
  ctx.fillStyle = foe.sail;
  ctx.beginPath();
  ctx.moveTo(-6, -74);
  ctx.lineTo(36, -8);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -70);
  ctx.lineTo(-40, -4);
  ctx.lineTo(-6, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f3e6c8';
  ctx.stroke();
}

function drawLug(ctx, foe) {
  ctx.fillStyle = foe.hullColor;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(32, 26);
  ctx.lineTo(0, 32);
  ctx.lineTo(-30, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#142018';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, 16);
  ctx.lineTo(2, -62);
  ctx.stroke();
  ctx.fillStyle = foe.sail;
  ctx.beginPath();
  ctx.moveTo(-28, -8);
  ctx.lineTo(8, -58);
  ctx.lineTo(30, -16);
  ctx.lineTo(-8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d7c49a';
  ctx.stroke();
}

function tag(ctx, text, x, y) {
  ctx.font = '800 16px "Roboto Condensed", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(7, 12, 18, 0.8)';
  ctx.fillRect(x - w / 2 - 6, y - 15, w + 12, 20);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText(text, x, y);
}

export function foeScreen(foe, projected, dist) {
  if (!projected) return null;
  const onHorizon = dist > 110;
  if (onHorizon && projected) {
    const sx = Math.max(360, Math.min(940, projected.sx));
    return {
      foe,
      sx,
      sy: 258,
      sailH: foe.rig === 'lateen' ? 124 : 108,
      listing: foe.hull <= 0 ? 0.6 : 0,
      dist,
    };
  }
  const sy = projected.sy;
  const sailH = Math.max(96, Math.min(200, 9000 / projected.fwd));
  return {
    foe,
    sx: projected.sx,
    sy,
    sailH,
    listing: foe.hull <= 0 ? 0.55 : 0,
    dist,
  };
}
