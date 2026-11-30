// A pocket chart of the whole sea: the islands and channels the captain can
// explore, plus the live positions of both ships. Drawn from the same world data
// as the big chart, never from a separate image.

export function drawMinimap(canvas, chart, ship, rival) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / chart.width;
  const sy = h / chart.height;
  const project = (x, y) => ({ x: x * sx, y: y * sy });

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0b2b32';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(185, 211, 194, .10)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo((w / 6) * i, 0);
    ctx.lineTo((w / 6) * i, h);
    ctx.moveTo(0, (h / 4) * i);
    ctx.lineTo(w, (h / 4) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(116, 186, 175, .22)';
  for (const shoal of chart.shoals) {
    const p = project(shoal.x, shoal.y);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, Math.max(1, shoal.rx * sx), Math.max(1, shoal.ry * sy), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const island of chart.islands) {
    const p = project(island.x, island.y);
    const radius = Math.max(2.5, island.radius * sx);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius, radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = island.port ? '#d8aa56' : '#8a8a62';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 226, 188, .55)';
    ctx.stroke();
  }
  const player = project(ship.x, ship.y);
  const enemy = project(rival.x, rival.y);
  ctx.strokeStyle = 'rgba(216, 170, 86, .42)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(enemy.x, enemy.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ec6c4b';
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4e6c4';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 4);
  ctx.lineTo(player.x + 3.5, player.y + 3);
  ctx.lineTo(player.x - 3.5, player.y + 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 226, 188, .75)';
  ctx.font = '8px Georgia, serif';
  ctx.fillText('N', w - 9, 10);
}
