import { BUILDINGS, DAY_DURATION_SECONDS, PRICE_PER_KWH } from './config.js';

export function computeSunIntensity(timeOfDay) {
  // Sunrise at 06:00 (0.25), solar noon at 12:00 (0.5), sunset at 18:00 (0.75)
  const dayStart = 0.22;
  const dayEnd = 0.78;
  if (timeOfDay <= dayStart || timeOfDay >= dayEnd) return 0;
  const normalized = (timeOfDay - dayStart) / (dayEnd - dayStart);
  return Math.max(0, Math.sin(normalized * Math.PI));
}

export function stepSimulation(state, dt) {
  state.elapsed += dt;

  // Update floating particles even when paused? Only animate when running.
  if (state.paused) return;

  const simDt = dt * state.speedMultiplier;

  // Advance time of day
  state.timeOfDay += simDt / DAY_DURATION_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
  }

  // Drift clouds
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * simDt;
    if (cloud.x - cloud.w > 1.05) {
      cloud.x = -cloud.w;
    }
  }

  // Base sunlight
  state.sunIntensity = computeSunIntensity(state.timeOfDay);

  // Tally buildings
  let panelCount = 0;
  let batteryCount = 0;
  let inverterCount = 0;

  for (const row of state.grid) {
    for (const cell of row) {
      if (!cell.building) continue;
      if (cell.building.type === 'solar') panelCount += 1;
      else if (cell.building.type === 'battery') batteryCount += 1;
      else if (cell.building.type === 'inverter') inverterCount += 1;
    }
  }

  const efficiencyMultiplier = 1 + Math.min(inverterCount * BUILDINGS.inverter.efficiencyBonus, 1.5);
  state.currentOutputKw = panelCount * BUILDINGS.solar.outputKw * state.sunIntensity * efficiencyMultiplier;
  state.maxStorageKwh = batteryCount * BUILDINGS.battery.storageKwh;

  // Convert simulation dt to in-game hours for kWh accounting
  const inGameHours = (simDt / DAY_DURATION_SECONDS) * 24;
  const generatedKwh = state.currentOutputKw * inGameHours;

  // Charge batteries up to capacity, export surplus to grid for revenue
  if (state.storedKwh < state.maxStorageKwh) {
    const space = state.maxStorageKwh - state.storedKwh;
    const charged = Math.min(space, generatedKwh * 0.4);
    state.storedKwh += charged;
    const exported = generatedKwh - charged;
    state.money += exported * PRICE_PER_KWH;
  } else {
    state.storedKwh = state.maxStorageKwh;
    state.money += generatedKwh * PRICE_PER_KWH;
  }

  // At night, slowly discharge batteries for continuous baseline income
  if (state.sunIntensity <= 0.02 && state.storedKwh > 0) {
    const discharge = Math.min(state.storedKwh, 1.5 * inGameHours);
    state.storedKwh -= discharge;
    state.money += discharge * PRICE_PER_KWH * 1.1;
  }

  // Update floating particles
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    state.particles[i].life -= dt * 1.15;
    if (state.particles[i].life <= 0) {
      state.particles.splice(i, 1);
    }
  }
}
