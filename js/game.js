import { createInitialState } from './state.js';
import { stepSimulation } from './simulation.js';
import { Renderer } from './renderer.js';
import { bindInput } from './input.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = createInitialState();
    this.renderer = new Renderer(canvas);
    this.rafId = null;
    this.lastTime = 0;

    this.dom = {
      money: document.getElementById('stat-money'),
      output: document.getElementById('stat-output'),
      storage: document.getElementById('stat-storage'),
      sun: document.getElementById('stat-sun'),
      time: document.getElementById('stat-time'),
      toast: document.getElementById('toast'),
      btnPause: document.getElementById('btn-pause'),
      btnSpeed: document.getElementById('btn-speed'),
      toolButtons: Array.from(document.querySelectorAll('.tool-btn')),
    };

    this.onResize = () => this.renderer.resize();
    this.cleanupInput = null;
  }

  start() {
    this.renderer.resize();
    window.addEventListener('resize', this.onResize);

    this.cleanupInput = bindInput({
      canvas: this.canvas,
      renderer: this.renderer,
      state: this.state,
      onToolChange: (tool) => this.selectTool(tool),
      onTogglePause: () => this.togglePause(),
    });

    for (const btn of this.dom.toolButtons) {
      btn.addEventListener('click', () => this.selectTool(btn.dataset.tool));
    }

    this.dom.btnPause.addEventListener('click', () => this.togglePause());
    this.dom.btnSpeed.addEventListener('click', () => this.toggleSpeed());

    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      stepSimulation(this.state, dt);
      this.renderer.render(this.state);
      this.updateHud();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  selectTool(toolId) {
    this.state.selectedTool = toolId;
    for (const btn of this.dom.toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === toolId);
    }
  }

  togglePause() {
    this.state.paused = !this.state.paused;
    this.dom.btnPause.textContent = this.state.paused ? 'Resume' : 'Pause';
  }

  toggleSpeed() {
    const next = this.state.speedMultiplier === 1 ? 2 : this.state.speedMultiplier === 2 ? 4 : 1;
    this.state.speedMultiplier = next;
    this.dom.btnSpeed.textContent = `${next}×`;
  }

  updateHud() {
    const s = this.state;
    this.dom.money.textContent = `$${Math.floor(s.money)}`;
    this.dom.output.textContent = `${s.currentOutputKw.toFixed(1)} kW`;
    this.dom.storage.textContent = `${s.storedKwh.toFixed(0)} / ${s.maxStorageKwh} kWh`;
    this.dom.sun.textContent = `${Math.round(s.sunIntensity * 100)}%`;

    const totalMinutes = Math.floor(s.timeOfDay * 24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    this.dom.time.textContent = `Day ${s.day} · ${hh}:${mm}`;

    const toastVisible = s.elapsed < s.toast.until && s.toast.text;
    this.dom.toast.classList.toggle('visible', Boolean(toastVisible));
    if (toastVisible) {
      this.dom.toast.textContent = s.toast.text;
    }
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    if (this.cleanupInput) this.cleanupInput();
  }
}
