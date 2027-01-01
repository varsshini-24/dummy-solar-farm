/**
 * Modular pixel-art environment renderer:
 * sky gradient, animated sun/moon, stars, mountains, clouds, grass border, and trees.
 */

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawSky(ctx, width, height, state) {
  const sun = state.sunIntensity;
  const horizonY = Math.round(height * 0.44);

  const topNight = [18, 26, 62];
  const topDay = [72, 168, 245];
  const midNight = [32, 44, 88];
  const midDay = [135, 212, 255];
  const botNight = [56, 62, 102];
  const botDay = [212, 245, 255];

  // Stepped pixel-art sky bands for a crisp retro feel
  const bands = 8;
  const bandH = Math.ceil(horizonY / bands);
  for (let i = 0; i < bands; i += 1) {
    const t = i / (bands - 1);
    const cTop = lerpColor(topNight, topDay, sun);
    const cMid = lerpColor(midNight, midDay, sun);
    const cBot = lerpColor(botNight, botDay, sun);
    let bandColor;
    if (t < 0.5) {
      const k = t * 2;
      bandColor = lerpColor(
        [lerp(topNight[0], topDay[0], sun), lerp(topNight[1], topDay[1], sun), lerp(topNight[2], topDay[2], sun)],
        [lerp(midNight[0], midDay[0], sun), lerp(midNight[1], midDay[1], sun), lerp(midNight[2], midDay[2], sun)],
        k
      );
    } else {
      const k = (t - 0.5) * 2;
      bandColor = lerpColor(
        [lerp(midNight[0], midDay[0], sun), lerp(midNight[1], midDay[1], sun), lerp(midNight[2], midDay[2], sun)],
        [lerp(botNight[0], botDay[0], sun), lerp(botNight[1], botDay[1], sun), lerp(botNight[2], botDay[2], sun)],
        k
      );
    }
    void cTop;
    void cMid;
    void cBot;
    pxRect(ctx, 0, i * bandH, width, bandH + 1, bandColor);
  }

  // Stars visible at dusk / night
  if (sun < 0.45) {
    const starAlpha = Math.min(1, (0.45 - sun) / 0.45);
    ctx.fillStyle = `rgba(255, 252, 224, ${starAlpha.toFixed(2)})`;
    for (let i = 0; i < 24; i += 1) {
      const sx = Math.round(((i * 97) % 100) * 0.01 * width);
      const sy = Math.round(((i * 53) % 100) * 0.01 * (horizonY * 0.72));
      const twinkle = (Math.sin(state.elapsed * 2.5 + i * 1.7) > 0.2 ? 3 : 2);
      ctx.fillRect(sx, sy, twinkle, twinkle);
    }
  }
}

export function drawAnimatedSun(ctx, width, height, state) {
  const dayStart = 0.22;
  const dayEnd = 0.78;
  const horizonY = Math.round(height * 0.38);

  if (state.timeOfDay > dayStart && state.timeOfDay < dayEnd) {
    const progress = (state.timeOfDay - dayStart) / (dayEnd - dayStart);
    const sunX = width * (0.1 + progress * 0.8);
    const sunY = horizonY - Math.sin(progress * Math.PI) * (height * 0.28);
    const p = 5; // pixel unit

    // Animated pulsing rays
    const pulse = Math.sin(state.elapsed * 3.5) > 0 ? 1 : 0;
    const rayOffsets = [
      [-5 - pulse, 0],
      [5 + pulse, 0],
      [0, -5 - pulse],
      [0, 5 + pulse],
      [-4, -4],
      [4, -4],
      [-4, 4],
      [4, 4],
    ];
    for (const [ox, oy] of rayOffsets) {
      pxRect(ctx, sunX + ox * p - p / 2, sunY + oy * p - p / 2, p, p, '#fde047');
    }

    // Soft outer glow box
    pxRect(ctx, sunX - 3.5 * p, sunY - 3.5 * p, 7 * p, 7 * p, 'rgba(253, 224, 71, 0.22)');

    // Pixel-art sun disc
    pxRect(ctx, sunX - 2 * p, sunY - 3 * p, 4 * p, 6 * p, '#facc15');
    pxRect(ctx, sunX - 3 * p, sunY - 2 * p, 6 * p, 4 * p, '#facc15');
    pxRect(ctx, sunX - 2 * p, sunY - 2 * p, 4 * p, 4 * p, '#fef08a');
    pxRect(ctx, sunX - p, sunY - p, 2 * p, 2 * p, '#fef9c3');
  } else {
    // Simple pixel moon at night
    const mx = width * 0.82;
    const my = height * 0.14;
    const p = 4;
    pxRect(ctx, mx - 2 * p, my - 2 * p, 4 * p, 4 * p, '#e2e8f0');
    pxRect(ctx, mx - p, my - 3 * p, 2 * p, 6 * p, '#e2e8f0');
    pxRect(ctx, mx - 3 * p, my - p, 6 * p, 2 * p, '#e2e8f0');
    pxRect(ctx, mx, my - 2 * p, 2 * p, 2 * p, '#cbd5e1');
  }
}

export function drawMountains(ctx, width, height, state) {
  const sun = state.sunIntensity;
  const baseY = Math.round(height * 0.44);
  const farColor = lerpColor([42, 54, 92], [116, 152, 186], sun);
  const nearColor = lerpColor([34, 48, 76], [84, 128, 150], sun);
  const snowColor = lerpColor([168, 184, 214], [248, 250, 252], sun);

  const peaksFar = [
    { x: 0.08, w: 0.24, h: 0.16 },
    { x: 0.28, w: 0.28, h: 0.22 },
    { x: 0.56, w: 0.3, h: 0.19 },
    { x: 0.82, w: 0.26, h: 0.21 },
  ];

  const drawPeak = (cx, pw, ph, fill, cap) => {
    const steps = 6;
    for (let s = 0; s < steps; s += 1) {
      const frac = 1 - s / steps;
      const rw = pw * frac;
      const ry = baseY - (ph / steps) * (s + 1);
      pxRect(ctx, cx - rw / 2, ry, rw, ph / steps + 2, s >= steps - 2 ? cap : fill);
    }
  };

  for (const pk of peaksFar) {
    drawPeak(pk.x * width, pk.w * width, pk.h * height, farColor, snowColor);
  }

  const peaksNear = [
    { x: 0.18, w: 0.26, h: 0.12 },
    { x: 0.44, w: 0.22, h: 0.11 },
    { x: 0.72, w: 0.28, h: 0.13 },
    { x: 0.94, w: 0.22, h: 0.1 },
  ];
  for (const pk of peaksNear) {
    drawPeak(pk.x * width, pk.w * width, pk.h * height, nearColor, snowColor);
  }
}

export function drawGrassTerrain(ctx, width, height, state) {
  const sun = state.sunIntensity;
  const horizonY = Math.round(height * 0.43);

  const grassTop = lerpColor([40, 82, 54], [92, 178, 76], sun);
  const grassMain = lerpColor([32, 68, 46], [72, 152, 64], sun);
  const tuftColor = lerpColor([46, 98, 62], [116, 204, 88], sun);

  // Rolling horizon grass lip
  pxRect(ctx, 0, horizonY, width, 16, grassTop);
  pxRect(ctx, 0, horizonY + 14, width, height - horizonY, grassMain);

  // Subtle pixel grass tufts scattered across background meadow
  const step = 48;
  for (let gx = 16; gx < width; gx += step) {
    for (let gy = horizonY + 24; gy < height - 16; gy += step) {
      const hash = ((gx * 31 + gy * 17) % 13);
      if (hash < 4) {
        const ox = (hash * 7) % 18;
        pxRect(ctx, gx + ox, gy, 4, 8, tuftColor);
        pxRect(ctx, gx + ox + 4, gy + 3, 4, 5, tuftColor);
      }
    }
  }
}

export function drawSkyClouds(ctx, width, height, state) {
  const sun = state.sunIntensity;
  const cloudFill = lerpColor([148, 163, 184], [255, 255, 255], sun);
  const cloudShade = lerpColor([100, 116, 139], [226, 238, 248], sun);

  for (const c of state.clouds) {
    const cx = c.x * width;
    const cy = Math.max(28, c.y * height * 0.42);
    const unit = 8;
    // Pixel-art puffy cloud
    pxRect(ctx, cx - 3 * unit, cy, 6 * unit, 2 * unit, cloudFill);
    pxRect(ctx, cx - 2 * unit, cy - unit, 4 * unit, unit, cloudFill);
    pxRect(ctx, cx - unit, cy - 1.5 * unit, 2 * unit, unit, cloudFill);
    pxRect(ctx, cx - 3 * unit, cy + 1.4 * unit, 6 * unit, 0.7 * unit, cloudShade);
  }
}

export function drawPixelTree(ctx, x, y, scale, sun, variant = 0) {
  const s = Math.max(2, Math.round(scale));
  const trunk = lerpColor([62, 42, 32], [116, 74, 46], sun);

  // Ground shadow
  pxRect(ctx, x - 3 * s, y + s, 7 * s, 2 * s, 'rgba(15, 23, 42, 0.25)');

  // Trunk
  pxRect(ctx, x - s * 0.5, y - 2 * s, s * 1.5, 4 * s, trunk);

  if (variant === 0) {
    // Pine tree
    const leafDark = lerpColor([20, 62, 42], [38, 126, 58], sun);
    const leafLight = lerpColor([34, 86, 56], [62, 164, 72], sun);
    pxRect(ctx, x - 3.5 * s, y - 4 * s, 7 * s, 2.5 * s, leafDark);
    pxRect(ctx, x - 2.5 * s, y - 6.5 * s, 5 * s, 2.5 * s, leafDark);
    pxRect(ctx, x - 1.5 * s, y - 8.5 * s, 3 * s, 2 * s, leafLight);
    pxRect(ctx, x - 2.5 * s, y - 4 * s, 2 * s, 2 * s, leafLight);
  } else {
    // Round leafy tree
    const leafDark = lerpColor([26, 72, 44], [52, 148, 54], sun);
    const leafLight = lerpColor([42, 102, 58], [102, 198, 74], sun);
    pxRect(ctx, x - 3 * s, y - 6 * s, 6.5 * s, 4.5 * s, leafDark);
    pxRect(ctx, x - 2 * s, y - 7.5 * s, 4.5 * s, 2 * s, leafLight);
    pxRect(ctx, x - 2 * s, y - 5.5 * s, 2.5 * s, 2.5 * s, leafLight);
  }
}

export function drawPerimeterTrees(ctx, board, width, height, state) {
  const { x, y, w, h } = board;
  const sun = state.sunIntensity;
  const spots = [];

  // Left & right meadow margins if there is room
  if (x > 46) {
    spots.push(
      { tx: x - 32, ty: y + h * 0.2, v: 0, s: 5 },
      { tx: x - 36, ty: y + h * 0.58, v: 1, s: 5 },
      { tx: x - 28, ty: y + h * 0.88, v: 0, s: 4 }
    );
  }
  if (width - (x + w) > 46) {
    spots.push(
      { tx: x + w + 32, ty: y + h * 0.24, v: 1, s: 5 },
      { tx: x + w + 38, ty: y + h * 0.62, v: 0, s: 5 },
      { tx: x + w + 30, ty: y + h * 0.9, v: 1, s: 4 }
    );
  }

  for (const t of spots) {
    if (t.ty > height * 0.35 && t.ty < height - 10) {
      drawPixelTree(ctx, t.tx, t.ty, t.s, sun, t.v);
    }
  }
}
