/**
 * Modular pixel-art placement tiles and farm plot border renderer.
 */

export function drawFarmPlotFrame(ctx, board) {
  const { x, y, w, h } = board;
  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(x - 10, y - 6, w + 20, h + 18);

  // Wooden fence / stone curb border
  ctx.fillStyle = '#78513a';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.fillStyle = '#a47148';
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
}

export function drawPlacementTiles(ctx, board, cols, rows, sun) {
  const { x, y, tile } = board;
  const shade = 0.56 + sun * 0.44;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cx = x + col * tile;
      const cy = y + row * tile;
      const alt = (row + col) % 2 === 0;

      // Lush alternating pixel-art grass tiles
      const r = Math.round((alt ? 114 : 98) * shade);
      const g = Math.round((alt ? 182 : 168) * shade);
      const b = Math.round((alt ? 84 : 74) * shade);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(cx, cy, tile, tile);

      // Subtle inner highlight bevel
      ctx.fillStyle = `rgba(255, 255, 255, ${0.06 * sun})`;
      ctx.fillRect(cx, cy, tile, 2);
      ctx.fillRect(cx, cy, 2, tile);

      // Decorative grass pixel tufts on select tiles
      const seed = (row * 13 + col * 7) % 11;
      if (seed === 0 || seed === 5) {
        ctx.fillStyle = `rgb(${Math.round(80 * shade)}, ${Math.round(142 * shade)}, ${Math.round(58 * shade)})`;
        const ox = cx + Math.floor(tile * 0.22) + seed * 2;
        const oy = cy + Math.floor(tile * 0.66);
        ctx.fillRect(ox, oy, 3, 6);
        ctx.fillRect(ox + 3, oy + 2, 3, 4);
      } else if (seed === 3) {
        // Tiny yellow/white meadow flower
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx + Math.floor(tile * 0.72), cy + Math.floor(tile * 0.26), 3, 3);
      }

      // Crisp pixel grid outline
      ctx.strokeStyle = 'rgba(22, 62, 34, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, tile - 1, tile - 1);
    }
  }
}
