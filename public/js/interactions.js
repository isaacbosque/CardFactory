import { TEXT_FIELDS } from './config.js';
import { state, getLayout, getArtTransform, saveLayoutsLocal } from './state.js';
import { boxToPx, getHandles } from './renderer.js';

export function bindCanvasInteractions(canvas, { onChange, onSelectField }) {
  let drag = null;

  function toCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      scaleX,
      scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const pt = toCanvasCoords(e);
    const layout = getLayout();

    drag = {
      mode: 'pan',
      field: null,
      handle: null,
      startX: pt.x,
      startY: pt.y,
      lastX: pt.x,
      lastY: pt.y,
      origBox: null,
    };

    if (state.showGuides) {
      // 1. Testa se clicou em uma das 8 alcas do campo selecionado
      const selBox = layout[state.selectedField];
      if (selBox && selBox.visible !== false) {
        const hitTol = Math.max(22, canvas.width * 0.02);
        const hitHandle = getHandles(selBox, canvas.width, canvas.height).find(
          (h) => Math.abs(pt.x - h.x) <= hitTol && Math.abs(pt.y - h.y) <= hitTol
        );
        if (hitHandle) {
          drag.mode = 'resize';
          drag.field = state.selectedField;
          drag.handle = hitHandle.id;
          drag.origBox = { ...selBox };
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      // 2. Testa se clicou dentro de alguma caixa de texto
      const hitField = TEXT_FIELDS.find((key) => {
        const b = layout[key];
        if (!b || b.visible === false) return false;
        const [x, y, w, h] = boxToPx(b, canvas.width, canvas.height);
        return pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h;
      });

      if (hitField) {
        drag.mode = 'move';
        drag.field = hitField;
        onSelectField(hitField);
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }

    // 3. Caso contrario, faz pan da arte limpa
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const pt = toCanvasCoords(e);
    const dxPx = pt.x - drag.lastX;
    const dyPx = pt.y - drag.lastY;
    drag.lastX = pt.x;
    drag.lastY = pt.y;

    const dxPct = (dxPx * 100) / canvas.width;
    const dyPct = (dyPx * 100) / canvas.height;
    const layout = getLayout();

    if (drag.mode === 'move' && drag.field) {
      const box = layout[drag.field];
      box.x = Number((box.x + dxPct).toFixed(1));
      box.y = Number((box.y + dyPct).toFixed(1));
      onChange(true);
    } else if (drag.mode === 'resize' && drag.field) {
      const box = layout[drag.field];
      const orig = drag.origBox;
      const totalDxPct = ((pt.x - drag.startX) * 100) / canvas.width;
      const totalDyPct = ((pt.y - drag.startY) * 100) / canvas.height;
      const hnd = drag.handle;

      let nx = orig.x;
      let ny = orig.y;
      let nw = orig.w;
      let nh = orig.h;

      if (hnd.includes('e')) nw = Math.max(2, orig.w + totalDxPct);
      if (hnd.includes('s')) nh = Math.max(1.5, orig.h + totalDyPct);
      if (hnd.includes('w')) {
        const clamped = Math.min(orig.w - 2, totalDxPct);
        nx = orig.x + clamped;
        nw = orig.w - clamped;
      }
      if (hnd.includes('n')) {
        const clamped = Math.min(orig.h - 1.5, totalDyPct);
        ny = orig.y + clamped;
        nh = orig.h - clamped;
      }

      box.x = Number(nx.toFixed(1));
      box.y = Number(ny.toFixed(1));
      box.w = Number(nw.toFixed(1));
      box.h = Number(nh.toFixed(1));
      onChange(true);
    } else {
      const tf = getArtTransform();
      tf.panX = Math.round((tf.panX || 0) + dxPx);
      tf.panY = Math.round((tf.panY || 0) + dyPx);
      onChange(false);
    }
  });

  const endDrag = () => {
    if (!drag) return;
    if (drag.mode === 'move' || drag.mode === 'resize') {
      saveLayoutsLocal();
    }
    drag = null;
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Zoom na arte usando scroll sobre o canvas (segurando Alt ou Ctrl)
  canvas.addEventListener('wheel', (e) => {
    if (!state.currentArte) return;
    e.preventDefault();
    const tf = getArtTransform();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    tf.zoom = Number(Math.max(0.25, Math.min(4, (tf.zoom || 1) + delta)).toFixed(2));
    onChange(false);
  }, { passive: false });

  // Ajuste fino pelas setas do teclado
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    if (!state.showGuides) return;

    e.preventDefault();
    const step = e.shiftKey ? 1.0 : 0.2;
    const box = getLayout()[state.selectedField];
    if (!box) return;

    if (e.key === 'ArrowLeft') box.x = Number((box.x - step).toFixed(1));
    if (e.key === 'ArrowRight') box.x = Number((box.x + step).toFixed(1));
    if (e.key === 'ArrowUp') box.y = Number((box.y - step).toFixed(1));
    if (e.key === 'ArrowDown') box.y = Number((box.y + step).toFixed(1));

    saveLayoutsLocal();
    onChange(true);
  });
}
