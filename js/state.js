import { GRID_COLS, GRID_ROWS, STARTING_MONEY, BUILDINGS } from './config.js';

export function createInitialState() {
  const grid = Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLS }, (_, col) => ({
      col,
      row,
      building: null,
    }))
  );

  // Place a small starter farm so the prototype is immediately alive
  grid[3][4].building = { type: 'solar', placedAt: 0 };
  grid[3][5].building = { type: 'solar', placedAt: 0 };
  grid[4][5].building = { type: 'battery', placedAt: 0 };

  return {
    money: STARTING_MONEY,
    day: 1,
    timeOfDay: 8 / 24, // 08:00 AM
    sunIntensity: 0.72,
    currentOutputKw: 0,
    storedKwh: 8,
    maxStorageKwh: BUILDINGS.battery.storageKwh,
    selectedTool: 'solar',
    paused: false,
    speedMultiplier: 1,
    hoverCell: null,
    elapsed: 0,
    grid,
    clouds: [
      { x: 0.15, y: 0.22, w: 0.18, h: 0.12, speed: 0.012, alpha: 0.22 },
      { x: 0.62, y: 0.58, w: 0.22, h: 0.14, speed: 0.008, alpha: 0.18 },
      { x: 0.85, y: 0.18, w: 0.15, h: 0.1, speed: 0.015, alpha: 0.2 },
    ],
    particles: [],
    toast: { text: '', until: 0 },
  };
}

export function showToast(state, text, durationSec = 2.0) {
  state.toast.text = text;
  state.toast.until = state.elapsed + durationSec;
}

export function placeBuilding(state, col, row, toolId) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false;
  const cell = state.grid[row][col];

  if (toolId === 'demolish') {
    if (!cell.building) return false;
    const def = BUILDINGS[cell.building.type];
    const refund = Math.floor((def?.cost ?? 0) * 0.5);
    state.money += refund;
    cell.building = null;
    state.particles.push({
      col,
      row,
      text: `+$${refund}`,
      color: '#fbbf24',
      life: 1.0,
    });
    return true;
  }

  const def = BUILDINGS[toolId];
  if (!def) return false;
  if (cell.building) {
    showToast(state, 'Tile already occupied');
    return false;
  }
  if (state.money < def.cost) {
    showToast(state, `Need $${def.cost} for ${def.name}`);
    return false;
  }

  state.money -= def.cost;
  cell.building = { type: toolId, placedAt: state.elapsed };
  state.particles.push({
    col,
    row,
    text: `-$${def.cost}`,
    color: '#93c5fd',
    life: 1.0,
  });
  return true;
}
