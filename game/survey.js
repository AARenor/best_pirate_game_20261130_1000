// Survey chart: a small whole-world inset so the player can plan a course in any direction.
const MAP_W = 224;
const MAP_H = 76;

function position(world, x, y) {
  return { x: 5 + x / world.width * (MAP_W - 10), y: 5 + y / world.height * (MAP_H - 10) };
}

export function drawSurvey(ctx, state) {
  const { world, player, raiders } = state;
  ctx.clearRect(0, 0, MAP_W, MAP_H);
  ctx.fillStyle = '#124e5d';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  ctx.strokeStyle = 'rgba(218, 236, 211, .14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= MAP_W; x += 37) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP_H); ctx.stroke();
  }
  for (let y = 0; y <= MAP_H; y += 25) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(244, 192, 74, .42)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  for (const port of world.ports) {
    const p = position(world, port.x, port.y);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#c2a76f';
  ctx.strokeStyle = '#0b2b36';
  for (const isle of world.islands) {
    const p = position(world, isle.x, isle.y);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(2, isle.r / 18), Math.max(1.5, isle.r / 28), 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  for (const port of world.ports) {
    const p = position(world, port.x, port.y);
    ctx.fillStyle = '#f4e3bd';
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  for (const raider of raiders) {
    if (!raider.alive) continue;
    const p = position(world, raider.x, raider.y);
    ctx.fillStyle = '#c95535';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  const me = position(world, player.x, player.y);
  ctx.save();
  ctx.translate(me.x, me.y);
  ctx.rotate(player.heading);
  ctx.fillStyle = '#f4c04a';
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-5, -4); ctx.lineTo(-3, 0); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(244, 227, 189, .8)';
  ctx.font = '10px Georgia, serif';
  ctx.fillText('W', 8, 13);
  ctx.fillText('E', MAP_W - 15, MAP_H - 5);
}
