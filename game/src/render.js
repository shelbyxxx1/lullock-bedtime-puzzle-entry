import { BAND_TARGET_X, BAND_Y, DESIGN_HEIGHT, DESIGN_WIDTH, PALETTE } from './config.js';

function rgba(hex, alpha = 1) {
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function rounded(ctx, left, top, width, height, radius, fill, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function ellipse(ctx, centerX, centerY, radiusX, radiusY, fill) {
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function words(ctx, value, left, top, size, fill, align = 'left', italic = false) {
  ctx.font = `${italic ? 'italic ' : ''}${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(value, left, top);
}

function smallCaps(ctx, value, left, top, size, fill, align = 'left', spacing = 2) {
  ctx.font = `${size}px Arial, sans-serif`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(value, left, top);
  ctx.letterSpacing = '0px';
}

function gradient(ctx, left, top, right, bottom, stops) {
  const paint = ctx.createLinearGradient(left, top, right, bottom);
  stops.forEach(([position, color]) => paint.addColorStop(position, color));
  return paint;
}

function glow(ctx, centerX, centerY, radius, color, opacity) {
  const paint = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
  paint.addColorStop(0, rgba(color, opacity));
  paint.addColorStop(1, rgba(color, 0));
  ellipse(ctx, centerX, centerY, radius, radius, paint);
}

function crescent(ctx, centerX, centerY, size, fill) {
  ctx.beginPath();
  ctx.moveTo(centerX + size * 0.4, centerY - size);
  ctx.bezierCurveTo(centerX - size * 1.3, centerY - size * 1.1, centerX - size * 1.5, centerY + size * 0.8, centerX - size * 0.15, centerY + size);
  ctx.bezierCurveTo(centerX + size * 0.45, centerY + size * 1.15, centerX + size * 0.9, centerY + size * 0.55, centerX + size, centerY + size * 0.2);
  ctx.bezierCurveTo(centerX - size * 0.1, centerY + size * 0.5, centerX - size * 0.5, centerY - size * 0.5, centerX + size * 0.4, centerY - size);
  ctx.fillStyle = fill;
  ctx.fill();
}

function star(ctx, centerX, centerY, size, fill) {
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - size);
  ctx.quadraticCurveTo(centerX, centerY, centerX + size, centerY);
  ctx.quadraticCurveTo(centerX, centerY, centerX, centerY + size);
  ctx.quadraticCurveTo(centerX, centerY, centerX - size, centerY);
  ctx.quadraticCurveTo(centerX, centerY, centerX, centerY - size);
  ctx.fillStyle = fill;
  ctx.fill();
}

function woodGrain(ctx, left, top, width, height, opacity = 0.13) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  for (let line = 0; line < 23; line += 1) {
    const lineY = top + (line / 22) * height;
    ctx.beginPath();
    ctx.moveTo(left, lineY);
    for (let segment = 1; segment <= 12; segment += 1) {
      const pointX = left + (segment / 12) * width;
      const pointY = lineY + Math.sin(segment * 0.7 + line * 0.8) * 3;
      ctx.lineTo(pointX, pointY);
    }
    ctx.lineWidth = line % 3 === 0 ? 1 : 0.5;
    ctx.strokeStyle = rgba(line % 2 === 0 ? PALETTE.woodLight : PALETTE.shadow, opacity);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindow(ctx) {
  ctx.save();
  ctx.shadowColor = rgba(PALETTE.shadow, 0.4);
  ctx.shadowBlur = 24;
  rounded(ctx, 963, 115, 224, 263, [110, 110, 4, 4], '#3b3538');
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.roundRect(976, 128, 198, 234, [98, 98, 2, 2]);
  ctx.clip();
  ctx.fillStyle = gradient(ctx, 976, 128, 976, 362, [[0, '#27324e'], [1, '#55516a']]);
  ctx.fillRect(976, 128, 198, 234);
  glow(ctx, 1102, 203, 82, PALETTE.moon, 0.1);
  crescent(ctx, 1100, 198, 24, rgba(PALETTE.moon, 0.92));
  [[1007, 197, 2], [1052, 157, 1.4], [1141, 239, 1.6], [1029, 285, 1.2], [1090, 311, 1]].forEach(([pointX, pointY, radius]) => {
    ellipse(ctx, pointX, pointY, radius, radius, rgba(PALETTE.cream, 0.48));
  });
  ctx.fillStyle = '#222d43';
  ctx.beginPath();
  ctx.moveTo(970, 337);
  ctx.bezierCurveTo(1034, 287, 1084, 343, 1180, 301);
  ctx.lineTo(1180, 370);
  ctx.lineTo(970, 370);
  ctx.fill();
  ctx.fillStyle = '#534b4a';
  ctx.fillRect(1069, 126, 8, 240);
  ctx.fillRect(970, 268, 210, 7);
  ctx.fillStyle = rgba(PALETTE.cream, 0.09);
  ctx.fillRect(1077, 128, 1, 230);
  ctx.restore();
  rounded(ctx, 949, 367, 253, 13, 3, '#75604f');
  rounded(ctx, 957, 380, 238, 7, 2, '#393339');
  ctx.beginPath();
  ctx.moveTo(1208, 121);
  ctx.bezierCurveTo(1167, 212, 1204, 339, 1184, 518);
  ctx.lineTo(1280, 546);
  ctx.lineTo(1280, 110);
  ctx.closePath();
  ctx.fillStyle = '#293044';
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.cream, 0.08);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1221, 131);
  ctx.bezierCurveTo(1196, 246, 1233, 355, 1216, 510);
  ctx.stroke();
}

function drawLamp(ctx) {
  glow(ctx, 167, 443, 224, '#dda36a', 0.2);
  ellipse(ctx, 173, 621, 76, 12, rgba(PALETTE.shadow, 0.35));
  rounded(ctx, 166, 443, 11, 158, 5, '#6f6354');
  rounded(ctx, 162, 446, 3, 150, 1, rgba(PALETTE.brassLight, 0.25));
  ellipse(ctx, 172, 610, 52, 11, '#72604a');
  ellipse(ctx, 172, 605, 42, 8, '#8b7657');
  const shade = gradient(ctx, 110, 346, 260, 445, [[0, '#d4bb8e'], [0.5, '#c4a373'], [1, '#9c815e']]);
  ctx.beginPath();
  ctx.moveTo(124, 354);
  ctx.quadraticCurveTo(172, 343, 221, 354);
  ctx.lineTo(257, 444);
  ctx.quadraticCurveTo(172, 459, 88, 444);
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.cream, 0.24);
  ctx.lineWidth = 1;
  for (let line = 0; line < 7; line += 1) {
    ctx.beginPath();
    ctx.moveTo(130 + line * 14, 355);
    ctx.lineTo(101 + line * 24, 443);
    ctx.stroke();
  }
  ellipse(ctx, 173, 445, 84, 7, '#967b59');
  ellipse(ctx, 173, 445, 72, 4, '#e2bd80');
}

function drawRoom(ctx, time) {
  ctx.fillStyle = gradient(ctx, 0, 0, 1280, 720, [[0, '#303347'], [0.48, '#4f4246'], [1, '#765b49']]);
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  glow(ctx, 185, 444, 690, '#d79b64', 0.24);
  ctx.fillStyle = rgba(PALETTE.cream, 0.025);
  ctx.fillRect(0, 569, DESIGN_WIDTH, 3);
  drawWindow(ctx);
  drawLamp(ctx);
  for (const mote of time.motes) {
    const pointX = mote.x + Math.sin(time.seconds * 0.06 + mote.phase) * 22;
    const pointY = mote.y + Math.sin(time.seconds * 0.1 + mote.phase) * 13;
    const opacity = 0.16 + Math.sin(time.seconds * 0.35 + mote.phase) * 0.07;
    glow(ctx, pointX, pointY, 7, PALETTE.brassLight, opacity * 0.3);
    ellipse(ctx, pointX, pointY, mote.radius, mote.radius, rgba(PALETTE.brassLight, opacity));
  }
  ctx.fillStyle = gradient(ctx, 0, 631, 0, 800, [[0, '#694c3d'], [0.18, '#674a3c'], [1, '#2a2933']]);
  ctx.fillRect(0, 631, DESIGN_WIDTH, 169);
  woodGrain(ctx, 0, 636, 1280, 66, 0.13);
  ctx.fillStyle = rgba(PALETTE.woodLight, 0.2);
  ctx.fillRect(0, 702, DESIGN_WIDTH, 2);
  ctx.fillStyle = rgba(PALETTE.shadow, 0.25);
  ctx.fillRect(0, 708, DESIGN_WIDTH, 92);
  ellipse(ctx, 706, 655, 407, 32, rgba(PALETTE.shadow, 0.34));
}

function drawLid(ctx, progress) {
  const frontY = 183 + 395 * progress;
  const leftTip = 358 - progress * 16;
  const rightTip = 1062 + progress * 16;
  const centerY = (frontY + 342) / 2;
  const outside = frontY > 342;
  ctx.save();
  ctx.shadowColor = rgba(PALETTE.shadow, 0.5);
  ctx.shadowBlur = 23;
  ctx.shadowOffsetY = 9;
  ctx.beginPath();
  ctx.moveTo(358, 342);
  ctx.lineTo(leftTip, frontY);
  ctx.quadraticCurveTo(leftTip, frontY - 7, leftTip + 11, frontY - 7);
  ctx.lineTo(rightTip - 11, frontY - 7);
  ctx.quadraticCurveTo(rightTip, frontY - 7, rightTip, frontY);
  ctx.lineTo(1062, 342);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 358, frontY, 1062, 342, [[0, '#ac8056'], [0.55, '#815b40'], [1, '#4c3830']]);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.clip();
  woodGrain(ctx, leftTip, Math.min(frontY, 342), rightTip - leftTip, Math.abs(frontY - 342), 0.18);
  if (!outside) {
    const inset = Math.abs(342 - frontY) * 0.1;
    rounded(ctx, 377, frontY + inset + 3, 666, Math.max(1, 342 - frontY - inset * 2 - 4), 8, '#30313b', rgba(PALETTE.brassLight, 0.35));
  }
  const verticalScale = Math.abs(342 - frontY) / 159;
  if (verticalScale > 0.12) {
    ctx.translate(710, centerY);
    ctx.scale(1, verticalScale);
    crescent(ctx, 0, -12, outside ? 23 : 19, rgba(PALETTE.brassLight, outside ? 0.3 : 0.72));
    star(ctx, -69, -13, 6, rgba(PALETTE.brassLight, 0.43));
    star(ctx, 65, -18, 4, rgba(PALETTE.brassLight, 0.5));
    star(ctx, 34, 9, 2.5, rgba(PALETTE.brassLight, 0.38));
    if (!outside) words(ctx, 'let the day unwind', 0, 38, 16, rgba(PALETTE.cream, 0.58), 'center', true);
  }
  ctx.restore();
  ctx.strokeStyle = rgba(PALETTE.brassLight, 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftTip + 10, frontY - 1);
  ctx.lineTo(rightTip - 10, frontY - 1);
  ctx.stroke();
}

function drawPin(ctx, pointX, pointY, golden, aligned) {
  if (aligned) glow(ctx, pointX, pointY, 39, PALETTE.brassLight, 0.32);
  ellipse(ctx, pointX + 1, pointY + 5, golden ? 9 : 3.5, golden ? 5 : 2.2, rgba(PALETTE.shadow, 0.35));
  ctx.strokeStyle = golden ? '#b89551' : '#8a744d';
  ctx.lineWidth = golden ? 6 : 2.8;
  ctx.beginPath();
  ctx.moveTo(pointX, pointY + 2);
  ctx.lineTo(pointX, pointY - (golden ? 5 : 3));
  ctx.stroke();
  ellipse(ctx, pointX, pointY - 5, golden ? 7.5 : 2.5, golden ? 6 : 2.1, golden ? (aligned ? '#f2dfac' : '#e6c477') : '#b79a62');
  if (golden) ellipse(ctx, pointX - 2, pointY - 7, 2.2, 1.5, rgba(PALETTE.cream, 0.72));
}

function drawCombTooth(ctx, targetX, rowY, aligned) {
  const fill = gradient(ctx, 446, rowY - 28, targetX, rowY - 9, [[0, '#86734e'], [0.65, '#d1b47c'], [1, '#ac8b53']]);
  rounded(ctx, 445, rowY - 31, targetX - 445 + 5, 8, 3, fill);
  rounded(ctx, targetX - 4, rowY - 30, 8, 15, 3, aligned ? '#e1c992' : '#c6aa73');
  ctx.fillStyle = aligned ? rgba(PALETTE.cream, 0.8) : rgba(PALETTE.cream, 0.4);
  ctx.fillRect(targetX - 1, rowY - 23, 2, 6);
  ctx.strokeStyle = rgba(PALETTE.cream, aligned ? 0.3 : 0.14);
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(targetX, rowY - 12);
  ctx.lineTo(targetX, rowY + 15);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCylinder(ctx, cylinder) {
  const barrel = gradient(ctx, 0, 365, 0, 563, [[0, '#8d784e'], [0.18, '#c6ad72'], [0.55, '#9d8555'], [1, '#514834']]);
  rounded(ctx, 464, 366, 535, 199, 25, barrel);
  ellipse(ctx, 995, 466, 21, 98, '#61543c');
  ellipse(ctx, 995, 466, 14, 88, '#877046');
  rounded(ctx, 442, 361, 12, 195, 4, '#88764e', rgba(PALETTE.brassLight, 0.15));
  [369, 547].forEach((pointY) => {
    ellipse(ctx, 448, pointY, 3.2, 3.2, '#ccb37f');
    ctx.strokeStyle = '#5b513b';
    ctx.beginPath();
    ctx.moveTo(446, pointY - 1);
    ctx.lineTo(450, pointY + 1);
    ctx.stroke();
  });
  BAND_Y.forEach((rowY, index) => {
    const band = cylinder.bands[index];
    const selected = cylinder.selected === index && !band.aligned;
    const surface = gradient(ctx, 0, rowY - 24, 0, rowY + 25, [[0, '#74623f'], [0.17, '#cbb17a'], [0.38, '#b79d66'], [0.78, '#9d8454'], [1, '#63543a']]);
    ctx.lineWidth = 1;
    rounded(ctx, 468, rowY - 24, 522, 49, 9, surface, rgba(PALETTE.brassLight, selected ? 0.62 : 0.17));
    ctx.fillStyle = rgba(PALETTE.cream, 0.13);
    ctx.fillRect(484, rowY - 16, 490, 1);
    for (let pin = 0; pin < 22; pin += 1) {
      const shift = Math.sin(band.angle) * 112;
      const pointX = 479 + ((pin * 23 + shift + 520) % 501);
      if (Math.abs(pointX - cylinder.pinX(index)) > 14) drawPin(ctx, pointX, rowY, false, false);
    }
    drawCombTooth(ctx, BAND_TARGET_X[index], rowY, band.aligned);
    drawPin(ctx, cylinder.pinX(index), rowY, true, band.aligned);
    ellipse(ctx, 409, rowY - 2, 17, 17, selected ? rgba(PALETTE.brassLight, 0.14) : rgba(PALETTE.shadow, 0.18));
    ctx.lineWidth = 1;
    if (selected) {
      ctx.beginPath();
      ctx.arc(409, rowY - 2, 17, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(PALETTE.brassLight, 0.6);
      ctx.stroke();
    }
    words(ctx, String(index + 1), 409, rowY - 1, 19, rgba(PALETTE.cream, band.aligned ? 0.45 : 0.82), 'center');
    if (band.aligned) {
      ctx.strokeStyle = rgba(PALETTE.cream, 0.6);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1028, rowY - 2);
      ctx.lineTo(1032, rowY + 2);
      ctx.lineTo(1039, rowY - 6);
      ctx.stroke();
    }
  });
}

function drawCrank(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#a78958';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1081, 485);
  ctx.lineTo(1113, 485);
  ctx.lineTo(1113, 519);
  ctx.lineTo(1141, 519);
  ctx.stroke();
  ellipse(ctx, 1085, 485, 7, 15, '#79613e');
  rounded(ctx, 1138, 507, 36, 23, 9, '#795a40', rgba(PALETTE.brassLight, 0.16));
  rounded(ctx, 1143, 509, 25, 4, 2, rgba(PALETTE.woodLight, 0.35));
}

function drawBox(ctx, state) {
  const front = gradient(ctx, 345, 570, 1080, 659, [[0, '#916744'], [0.42, '#80583d'], [1, '#4a3630']]);
  rounded(ctx, 383, 640, 52, 28, 8, '#3c3030');
  rounded(ctx, 987, 640, 52, 28, 8, '#3c3030');
  drawCrank(ctx);
  ctx.save();
  ctx.shadowColor = rgba(PALETTE.shadow, 0.52);
  ctx.shadowBlur = 27;
  rounded(ctx, 342, 326, 742, 292, 26, front);
  ctx.shadowBlur = 0;
  rounded(ctx, 360, 344, 706, 250, 16, '#242630', rgba(PALETTE.brassLight, 0.32));
  rounded(ctx, 368, 352, 690, 232, 11, gradient(ctx, 368, 350, 1050, 580, [[0, '#252730'], [0.6, '#333139'], [1, '#24232a']]));
  ctx.restore();
  [442, 954].forEach((pointX) => {
    rounded(ctx, pointX, 330, 44, 13, 3, '#9f8153');
    ctx.fillStyle = rgba(PALETTE.cream, 0.25);
    ctx.fillRect(pointX + 4, 332, 36, 1);
  });
  if (state.lid < 0.4) drawLid(ctx, state.lid);
  drawCylinder(ctx, state.cylinder);
  if (state.lid >= 0.4) drawLid(ctx, state.lid);
  rounded(ctx, 342, 583, 742, 70, [4, 4, 17, 17], front);
  woodGrain(ctx, 355, 588, 711, 58, 0.24);
  rounded(ctx, 357, 592, 711, 47, 5, 'transparent', rgba(PALETTE.brassLight, 0.21));
  ctx.fillStyle = rgba(PALETTE.brassLight, 0.2);
  ctx.fillRect(360, 586, 704, 2);
  rounded(ctx, 699, 578, 26, 39, 5, '#ad8b54', rgba(PALETTE.brassLight, 0.3));
  ellipse(ctx, 712, 599, 3, 4, '#493f30');
  smallCaps(ctx, 'LULLOCK', 551, 617, 13, rgba(PALETTE.brassLight, 0.5), 'center', 4);
  star(ctx, 874, 616, 8, rgba(PALETTE.brassLight, 0.4));
  ctx.strokeStyle = rgba(PALETTE.brassLight, 0.22);
  ctx.beginPath();
  ctx.moveTo(820, 616);
  ctx.lineTo(848, 616);
  ctx.moveTo(900, 616);
  ctx.lineTo(928, 616);
  ctx.stroke();
}

function drawDarkness(ctx, dim) {
  ctx.fillStyle = rgba(PALETTE.night, 0.02 + dim * 0.87);
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  const vignette = ctx.createRadialGradient(700, 406, 210, 640, 400, 810);
  vignette.addColorStop(0, rgba(PALETTE.night, 0));
  vignette.addColorStop(1, rgba(PALETTE.night, 0.35 + dim * 0.12));
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  glow(ctx, 1098, 198, 72, PALETTE.moon, dim * 0.032);
}

function drawHeader(ctx, state) {
  ctx.save();
  ctx.globalAlpha = state.phase === 'breath' || state.phase === 'rest' ? 0.45 : 1;
  crescent(ctx, 87, 45, 7, rgba(PALETTE.brassLight, 0.68));
  smallCaps(ctx, 'A QUIET ENDING', 108, 45, 11, rgba(PALETTE.cream, 0.57), 'left', 2.5);
  words(ctx, 'Lullock', 78, 94, 52, rgba(PALETTE.cream, 0.95));
  words(ctx, 'the winding music box', 81, 139, 20, rgba(PALETTE.soft, 0.84));
  ctx.restore();
}

function drawPlayCopy(ctx, state) {
  if (state.phase === 'play') {
    words(ctx, 'A little less', 80, 242, 31, rgba(PALETTE.cream, 0.9));
    words(ctx, 'to carry.', 80, 281, 31, rgba(PALETTE.cream, 0.9));
    words(ctx, 'Three bands.', 82, 314, 19, rgba(PALETTE.soft, 0.86));
    words(ctx, 'Three soft notes.', 82, 339, 19, rgba(PALETTE.soft, 0.86));
    words(ctx, 'Bring each gold pin beneath its tooth.', 640, 714, 24, rgba(PALETTE.cream, 0.94), 'center');
    smallCaps(ctx, 'DRAG SLOWLY    /    1  2  3 OR TAB TO CHOOSE    /    ←  → TO TURN', 640, 751, 12, rgba(PALETTE.soft, 0.85), 'center', 1);
  } else {
    words(ctx, 'A little tune.', 80, 242, 31, rgba(PALETTE.cream, 0.87));
    words(ctx, 'A softer room.', 80, 281, 29, rgba(PALETTE.cream, 0.87));
    words(ctx, 'Nothing more to turn.', 82, 326, 19, rgba(PALETTE.soft, 0.8));
    words(ctx, 'let the last notes settle…', 640, 714, 25, rgba(PALETTE.cream, 0.86), 'center', true);
    star(ctx, 1120, 414, 6, rgba(PALETTE.brassLight, 0.38));
    words(ctx, '♪', 1152, 368, 26, rgba(PALETTE.brassLight, 0.43), 'center');
    words(ctx, '♫', 1117, 330, 19, rgba(PALETTE.brassLight, 0.28), 'center');
  }
  state.cylinder.bands.forEach((band, index) => {
    ellipse(ctx, 620 + index * 20, 679, 3.5, 3.5, rgba(PALETTE.brassLight, band.aligned ? 0.85 : 0.2));
  });
}

function drawBreath(ctx, state) {
  const breathState = state.breath.state();
  const radius = 101 + breathState.progress * 69;
  const appearance = state.preview ? 1 : Math.min(1, state.breath.elapsed / 1800, (state.breath.totalMs - state.breath.elapsed) / 1400);
  ctx.save();
  ctx.globalAlpha = appearance;
  glow(ctx, 640, 363, radius * 1.65, PALETTE.moon, 0.11);
  ellipse(ctx, 640, 363, radius, radius, rgba(PALETTE.moon, 0.055));
  ctx.beginPath();
  ctx.arc(640, 363, radius, 0, Math.PI * 2);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = rgba(PALETTE.moon, 0.32);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 363, radius - 7, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(PALETTE.moon, 0.045);
  ctx.stroke();
  words(ctx, breathState.label, 640, 583, 46, rgba(PALETTE.cream, 0.91), 'center');
  for (let index = 0; index < 4; index += 1) {
    ellipse(ctx, 613 + index * 18, 641, 2.4, 2.4, rgba(PALETTE.moon, index <= breathState.cycle ? 0.5 : 0.14));
  }
  ctx.restore();
}

function drawRest(ctx, state) {
  const opacity = Math.min(1, state.phaseTime / 1800);
  glow(ctx, 640, 366, 135, PALETTE.moon, 0.028 * (1 - opacity));
  words(ctx, 'goodnight', 640, 399, 25, rgba(PALETTE.cream, opacity * 0.79), 'center');
}

export function render(ctx, width, height, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
  drawRoom(ctx, state.time);
  drawBox(ctx, state);
  drawDarkness(ctx, state.dim);
  drawHeader(ctx, state);
  if (state.phase === 'play' || state.phase === 'lullaby') drawPlayCopy(ctx, state);
  if (state.phase === 'breath') drawBreath(ctx, state);
  if (state.phase === 'rest') drawRest(ctx, state);
  ctx.restore();
}
