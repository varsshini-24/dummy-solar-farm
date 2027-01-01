import { placeBuilding } from './state.js';

export function bindInput({ canvas, renderer, state, onToolChange, onTogglePause }) {
  const handlePointerMove = (e) => {
    state.hoverCell = renderer.screenToCell(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    state.hoverCell = null;
  };

  const handlePointerDown = (e) => {
    const cell = renderer.screenToCell(e.clientX, e.clientY);
    if (!cell) return;
    if (e.button === 2) {
      placeBuilding(state, cell.col, cell.row, 'demolish');
    } else if (e.button === 0) {
      placeBuilding(state, cell.col, cell.row, state.selectedTool);
    }
  };

  const handleContextMenu = (e) => e.preventDefault();

  const handleKeyDown = (e) => {
    if (e.key === '1') onToolChange('solar');
    else if (e.key === '2') onToolChange('battery');
    else if (e.key === '3') onToolChange('inverter');
    else if (e.key === '4') onToolChange('demolish');
    else if (e.code === 'Space') {
      e.preventDefault();
      onTogglePause();
    }
  };

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('keydown', handleKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerleave', handlePointerLeave);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('contextmenu', handleContextMenu);
    window.removeEventListener('keydown', handleKeyDown);
  };
}
