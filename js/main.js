import { Game } from './game.js';

function init() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Could not find #game-canvas element');
  }
  const game = new Game(canvas);
  game.start();
  window.__solarFarm = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
