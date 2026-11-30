// Cartography: soundings, rhumb labels, depth contours and the survey rose that make the sea read as a chart.
const SEA_TOP = 190;
const SEA_BOTTOM = 648;
const VIEW_W = 1280;

function inChart(x, y) {
  return x > -60 && x < VIEW_W + 60 && y > SEA_TOP - 20 && y < SEA_BOTTOM + 20;
}

function drawSoundings(ctx, cam, project) {
  ctx.save();
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  for (let wx = -400; wx < 3400; wx += 240) {
    for (let wy = -200; wy < 2400; wy += 230) {
      const p = project(wx, wy);
      if (!inChart(p.x, p.y)) continue;
      const depth = 4 + ((Math.abs(wx * 7 + wy * 13) % 11) + Math.floor(wy / 230)) % 9;
      ctx.fillStyle = 'rgba(233, 239, 205, .24)';
      ctx.fillText(`${depth}`, p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(p.x + 3, p.y - 4);
      ctx.lineTo(p.x + 8, p.y + 3);
      ctx.lineTo(p.x - 2, p.y + 3);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDepthContours(ctx, cam, world, project) {
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = 'rgba(242, 216, 158, .24)';
  ctx.lineWidth = 1.4;
  for (const isle of world.islands) {
    const p = project(isle.x, isle.y);
    if (!inChart(p.x, p.y)) continue;
    for (let band = 1; band <= 3; band++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, isle.r * (1.25 + band * .42), isle.r * (.9 + band * .3), -.14 * isle.seed, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSeaLanes(ctx, world, project) {
  ctx.save();
  ctx.setLineDash([11, 8]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(244, 192, 74, .48)';
  for (let i = 0; i < world.ports.length; i++) {
    const a = world.ports[i];
    const b = world.ports[(i + 1) % world.ports.length];
    const pa = project(a.x, a.y);
    const pb = project(b.x, b.y);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawSurveyRose(ctx, cam, project) {
  const p = project(1600, 1200);
  if (!inChart(p.x, p.y)) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = 'rgba(244, 192, 74, .55)';
  ctx.fillStyle = 'rgba(244, 192, 74, .3)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const long = i % 2 === 0 ? 78 : 52;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - .17) * long * .55, Math.sin(a - .17) * long * .55);
    ctx.lineTo(Math.cos(a) * long, Math.sin(a) * long);
    ctx.lineTo(Math.cos(a + .17) * long * .55, Math.sin(a + .17) * long * .55);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244, 227, 189, .75)';
  ctx.fillText('N', 0, -96);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawChartFurniture(ctx, cam, world) {
  ctx.save();
  ctx.strokeStyle = 'rgba(235, 245, 224, .28)';
  ctx.lineWidth = 1;
  ctx.font = '10px Georgia, serif';
  ctx.fillStyle = 'rgba(235, 245, 224, .42)';
  for (let x = 0; x <= VIEW_W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, SEA_TOP);
    ctx.lineTo(x, SEA_TOP + 8);
    ctx.moveTo(x, SEA_BOTTOM);
    ctx.lineTo(x, SEA_BOTTOM - 8);
    ctx.stroke();
    ctx.fillText(`${Math.round(cam.x - 640 + x)}`, x + 3, SEA_BOTTOM - 12);
  }
  for (let y = SEA_TOP + 40; y < SEA_BOTTOM; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y); ctx.lineTo(9, y);
    ctx.moveTo(VIEW_W, y); ctx.lineTo(VIEW_W - 9, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(cam.y - 385 + y)}`, 12, y - 3);
  }
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = 'rgba(244, 227, 189, .14)';
  ctx.fillText('THE SUNDERED SEA', 292, SEA_BOTTOM - 34);
  ctx.restore();
}

export function drawCartographicDetail(ctx, cam, world, project) {
  drawSoundings(ctx, cam, project);
  drawSeaLanes(ctx, world, project);
  drawDepthContours(ctx, cam, world, project);
  drawSurveyRose(ctx, cam, project);
  drawChartFurniture(ctx, cam, world);
}
