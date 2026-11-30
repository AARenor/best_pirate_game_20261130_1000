// The small voyage chart in the side panel: where the harbours, reefs and hostile sails lie.
export function drawMinimap(state) {
  const canvas = document.getElementById('minimap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const scale = Math.min((w - 8) / state.world.width, (h - 8) / state.world.height);
  const px = (x) => 4 + x * scale;
  const py = (y) => 4 + y * scale;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0a3040';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(151, 206, 195, .13)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= state.world.width; x += 400) { ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), h); ctx.stroke(); }
  for (let y = 0; y <= state.world.height; y += 400) { ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(w, py(y)); ctx.stroke(); }
  ctx.fillStyle = '#3d6147';
  for (const island of state.world.islands) {
    ctx.beginPath(); ctx.ellipse(px(island.x), py(island.y), Math.max(2, island.r * scale), Math.max(1.5, island.r * scale * 0.7), 0, 0, 7); ctx.fill();
  }
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(214, 165, 82, .55)';
  ctx.beginPath(); ctx.moveTo(px(state.world.ports[0].x), py(state.world.ports[0].y)); ctx.lineTo(px(state.world.ports[1].x), py(state.world.ports[1].y)); ctx.lineTo(px(state.world.ports[2].x), py(state.world.ports[2].y)); ctx.stroke();
  ctx.setLineDash([]);
  for (const port of state.world.ports) {
    ctx.fillStyle = '#ffd275';
    ctx.beginPath(); ctx.arc(px(port.x), py(port.y), 3, 0, 7); ctx.fill();
    ctx.font = '7px Lato, sans-serif'; ctx.fillStyle = '#ecdcb4';
    ctx.fillText(port.name.slice(0, 5), px(port.x) + 5, py(port.y) + 3);
  }
  for (const raider of state.raiders) {
    if (!raider.alive) continue;
    ctx.fillStyle = '#d16548';
    ctx.beginPath(); ctx.arc(px(raider.x), py(raider.y), 3, 0, 7); ctx.fill();
  }
  ctx.save();
  ctx.translate(px(state.player.x), py(state.player.y));
  ctx.rotate(state.player.heading + Math.PI / 2);
  ctx.fillStyle = '#88d5c8';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(0, 2); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b9d8d2';
  ctx.beginPath(); ctx.moveTo(w - 21, 14); ctx.lineTo(w - 21, 31); ctx.stroke();
  ctx.save(); ctx.translate(w - 21, 14); ctx.rotate(state.wind.dir - Math.PI / 2);
  ctx.fillStyle = '#ffd275'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3, 6); ctx.lineTo(-3, 6); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.font = '7px Georgia, serif'; ctx.fillStyle = 'rgba(236, 220, 180, .65)';
  ctx.fillText('W', w - 24, 9);
}
