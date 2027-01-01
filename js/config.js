export const GRID_COLS = 12;
export const GRID_ROWS = 8;

export const STARTING_MONEY = 500;
export const DAY_DURATION_SECONDS = 90; // Full 24h in-game day
export const PRICE_PER_KWH = 1.4; // Credits earned per kWh exported

export const BUILDINGS = {
  solar: {
    id: 'solar',
    name: 'Solar Panel',
    cost: 100,
    outputKw: 5.0,
    storageKwh: 0,
    efficiencyBonus: 0,
  },
  battery: {
    id: 'battery',
    name: 'Battery Bank',
    cost: 150,
    outputKw: 0,
    storageKwh: 40,
    efficiencyBonus: 0,
  },
  inverter: {
    id: 'inverter',
    name: 'Substation',
    cost: 200,
    outputKw: 0,
    storageKwh: 0,
    efficiencyBonus: 0.25,
  },
};

export const REFUND_RATIO = 0.5;
