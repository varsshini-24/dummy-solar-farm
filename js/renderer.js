import { GRID_COLS, GRID_ROWS } from './config.js';
import {
  drawSky,
  drawAnimatedSun,
  drawMountains,
  drawSkyClouds,
  drawGrassTerrain,
  drawPerimeterTrees,
} from './render/environment.js';
import { drawFarmPlotFrame, drawPlacementTiles } from './render/tiles.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.board = { x: 0, y: 0, w: 0, h: 0, tile: 0 };
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(240, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    const padX = 96;
    const padTop = Math.max(115, Math.floor(this.height * 0.24));
    const padBottom = 28;
    const availW = Math.max(160, this.width - padX * 2);
    const availH = Math.max(120, this.height - padTop - padBottom);
    const tile = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
    const w = tile * GRID_COLS;
    const h = tile * GRID_ROWS;

    this.board = {
      x: Math.floor((this.width - w) / 2),
      y: Math.floor(padTop + (availH - h) / 2),
      w,
      h,
      tile,
    };
  }

  screenToCell(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const col = Math.floor((x - this.board.x) / this.board.tile);
    const row = Math.floor((y - this.board.y) / this.board.tile);
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return { col, row };
  }

  render(state) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    drawSky(ctx, this.width, this.height, state);
    drawAnimatedSun(ctx, this.width, this.height, state);
    drawSkyClouds(ctx, this.width, this.height, state);
    drawMountains(ctx, this.width, this.height, state);
    drawGrassTerrain(ctx, this.width, this.height, state);
    drawFarmPlotFrame(ctx, this.board);
    drawPlacementTiles(ctx, this.board, GRID_COLS, GRID_ROWS, state.sunIntensity);
    drawPerimeterTrees(ctx, this.board, this.width, this.height, state);
    this.drawBuildings(ctx, state);
    this.drawHover(ctx, state);
    this.drawParticles(ctx, state);

    ctx.restore();
  }

  drawBackground(ctx, state) {
    const sun = state.sunIntensity;
    // Blend sky/surroundings from night indigo to warm sunlit slate-teal
    const r = Math.round(15 + sun * 18);
    const g = Math.round(23 + sun * 38);
    const b = Math.round(42 + sun * 28);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle board shadow
    const { x, y, w, h } = this.board;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 6, w + 20, h + 20, 14);
    ctx.fill();

    // Board frame
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, w + 12, h + 12, 12);
    ctx.fill();
  }

  drawGrid(ctx, state) {
    const { x, y, tile } = this.board;
    const sun = state.sunIntensity;

    for (let row = 0; row < GRID_ROWS; row += 1) {
      for (let col = 0; col < GRID_COLS; col += 1) {
        const cx = x + col * tile;
        const cy = y + row * tile;
        const alt = (row + col) % 2 === 0;

        // Warm sunlit meadow/desert tones shifting cooler at night
        const baseR = alt ? 102 : 94;
        const baseG = alt ? 142 : 132;
        const baseB = alt ? 88 : 80;
        const shade = 0.52 + sun * 0.48;

        ctx.fillStyle = `rgb(${Math.round(baseR * shade)}, ${Math.round(baseG * shade)}, ${Math.round(baseB * shade)})`;
        ctx.fillRect(cx, cy, tile, tile);

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, tile - 1, tile - 1);
      }
    }
  }

  drawBuildings(ctx, state) {
    const { x, y, tile } = this.board;
    const batteryFill = state.maxStorageKwh > 0 ? state.storedKwh / state.maxStorageKwh : 0;

    for (let row = 0; row < GRID_ROWS; row += 1) {
      for (let col = 0; col < GRID_COLS; col += 1) {
        const b = state.grid[row][col].building;
        if (!b) continue;
        const cx = x + col * tile;
        const cy = y + row * tile;

        if (b.type === 'solar') this.drawSolarPanel(ctx, cx, cy, tile, state.sunIntensity);
        else if (b.type === 'battery') this.drawBattery(ctx, cx, cy, tile, batteryFill);
        else if (b.type === 'inverter') this.drawSubstation(ctx, cx, cy, tile, state.elapsed);
      }
    }
  }

  drawSolarPanel(ctx, x, y, size, sun) {
    const pad = size * 0.1;
    const w = size - pad * 2;
    const h = size - pad * 2;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 3, y + pad + 5, w, h * 0.88, 4);
    ctx.fill();

    // Aluminum frame
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, w, h * 0.84, 4);
    ctx.fill();

    // Photovoltaic cells
    const inset = size * 0.05;
    const blueBoost = Math.round(sun * 48);
    ctx.fillStyle = `rgb(24, ${58 + Math.round(sun * 22)}, ${118 + blueBoost})`;
    ctx.fillRect(x + pad + inset, y + pad + inset, w - inset * 2, h * 0.84 - inset * 2);

    // Cell grid lines
    ctx.strokeStyle = 'rgba(148, 197, 253, 0.45)';
    ctx.lineWidth = 1;
    const cols = 3;
    const rows = 2;
    for (let i = 1; i < cols; i += 1) {
      const lx = x + pad + inset + ((w - inset * 2) / cols) * i;
      ctx.beginPath();
      ctx.moveTo(lx, y + pad + inset);
      ctx.lineTo(lx, y + pad + h * 0.84 - inset);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j += 1) {
      const ly = y + pad + inset + ((h * 0.84 - inset * 2) / rows) * j;
      ctx.beginPath();
      ctx.moveTo(x + pad + inset, ly);
      ctx.lineTo(x + pad + w - inset, ly);
      ctx.stroke();
    }

    // Sunlight glint
    if (sun > 0.15) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + sun * 0.14})`;
      ctx.beginPath();
      ctx.moveTo(x + pad + inset, y + pad + inset);
      ctx.lineTo(x + pad + w * 0.55, y + pad + inset);
      ctx.lineTo(x + pad + w * 0.25, y + pad + h * 0.84 - inset);
      ctx.lineTo(x + pad + inset, y + pad + h * 0.84 - inset);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawBattery(ctx, x, y, size, fillRatio) {
    const pad = size * 0.14;
    const w = size - pad * 2;
    const h = size - pad * 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 3, y + pad + 4, w, h, 5);
    ctx.fill();

    // Casing
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, w, h, 5);
    ctx.fill();
    ctx.stroke();

    // Charge bar
    const innerPad = size * 0.1;
    const barW = w - innerPad * 2;
    const barH = h - innerPad * 2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + pad + innerPad, y + pad + innerPad, barW, barH);

    const fillH = Math.max(0, Math.min(1, fillRatio)) * barH;
    ctx.fillStyle = fillRatio > 0.5 ? '#34d399' : fillRatio > 0.2 ? '#fbbf24' : '#f87171';
    ctx.fillRect(
      x + pad + innerPad,
      y + pad + innerPad + (barH - fillH),
      barW,
      fillH
    );
  }

  drawSubstation(ctx, x, y, size, elapsed) {
    const pad = size * 0.12;
    const w = size - pad * 2;
    const h = size - pad * 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 3, y + pad + 4, w, h, 6);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Pulsing amber status dot
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);
    ctx.fillStyle = `rgba(245, 158, 11, ${0.6 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHover(ctx, state) {
    if (!state.hoverCell) return;
    const { col, row } = state.hoverCell;
    const { x, y, tile } = this.board;
    const cx = x + col * tile;
    const cy = y + row * tile;
    const isDemolish = state.selectedTool === 'demolish';

    ctx.fillStyle = isDemolish
      ? 'rgba(248, 113, 113, 0.25)'
      : 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(cx, cy, tile, tile);

    ctx.strokeStyle = isDemolish ? '#f87171' : '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 1, cy + 1, tile - 2, tile - 2);
  }

  drawClouds(ctx, state) {
    const { x, y, w, h } = this.board;
    for (const c of state.clouds) {
      const cx = x + c.x * w;
      const cy = y + c.y * h;
      const rw = c.w * w;
      const rh = c.h * h;
      ctx.fillStyle = `rgba(255, 255, 255, ${c.alpha * (0.4 + state.sunIntensity * 0.6)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticles(ctx, state) {
    const { x, y, tile } = this.board;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';

    for (const p of state.particles) {
      const px = x + (p.col + 0.5) * tile;
      const py = y + p.row * tile - (1 - p.life) * 26;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, px, py);
    }
    ctx.globalAlpha = 1;
  }
}
