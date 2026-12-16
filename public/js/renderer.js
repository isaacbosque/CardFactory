import { TEXT_FIELDS } from './config.js';
import { state, getCurrentCard, getLayout, resolveTemplate, getArtTransform } from './state.js';

export function boxToPx(box, W, H) {
  return [
    (Number(box.x) || 0) * W / 100,
    (Number(box.y) || 0) * H / 100,
    Math.max(1, (Number(box.w) || 1) * W / 100),
    Math.max(1, (Number(box.h) || 1) * H / 100),
  ];
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (rad <= 0.1) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function measureWithSpacing(ctx, text, spacing) {
  if (!spacing) return ctx.measureText(text).width;
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    width += ctx.measureText(text[i]).width;
    if (i < text.length - 1) width += spacing;
  }
  return width;
}

function wrapText(ctx, text, maxW, spacing) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = line + ' ' + words[i];
      if (measureWithSpacing(ctx, test, spacing) > maxW) {
        out.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function drawTextLine(ctx, line, x, y, w, align, spacing, strokeEnabled) {
  const lineW = measureWithSpacing(ctx, line, spacing);
  let startX = x;
  if (align === 'center') startX = x + (w - lineW) / 2;
  else if (align === 'right') startX = x + w - lineW;

  if (!spacing) {
    ctx.textAlign = align;
    const anchorX = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
    if (strokeEnabled) ctx.strokeText(line, anchorX, y);
    ctx.fillText(line, anchorX, y);
    return;
  }

  ctx.textAlign = 'left';
  let cursor = startX;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (strokeEnabled) ctx.strokeText(ch, cursor, y);
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
}

function drawTextField(ctx, text, fieldName, cfg, W, H, overflows) {
  if (!cfg || !cfg.visible) return;
  let content = String(text ?? '').trim();
  if (!content) return;
  if (cfg.uppercase) content = content.toUpperCase();

  const [x, y, w, h] = boxToPx(cfg, W, H);
  const multiline = fieldName === 'texto' || fieldName === 'flavor' || fieldName === 'nome';
  const fontFamily = cfg.font ? `"${cfg.font}", Georgia, serif` : 'Alegreya, Georgia, serif';
  const italicPart = cfg.italic ? 'italic ' : '';
  const weightPart = String(cfg.weight || '400');
  const lineHeightRatio = Math.max(0.85, Number(cfg.lineHeight) || 1.18);
  const spacing = (Number(cfg.letterSpacing) || 0) * (W / 1500);

  let fontSize = Math.max(12, Math.round(W * (Number(cfg.maxSize) || 3.2) / 100));
  let lines = [content];

  for (; fontSize >= 12; fontSize -= 2) {
    ctx.font = `${italicPart}${weightPart} ${fontSize}px ${fontFamily}`;
    lines = multiline ? wrapText(ctx, content, w, spacing) : [content];
    const totalH = lines.length * fontSize * lineHeightRatio;
    const fitsW = lines.every((l) => measureWithSpacing(ctx, l, spacing) <= w + 1);
    if (totalH <= h + 1 && fitsW) break;
  }

  const finalH = lines.length * fontSize * lineHeightRatio;
  if (finalH > h + 2 || lines.some((l) => measureWithSpacing(ctx, l, spacing) > w + 2)) {
    overflows.push(fieldName);
  }

  ctx.save();
  ctx.font = `${italicPart}${weightPart} ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = cfg.opacity === undefined ? 1 : Math.max(0, Math.min(1, Number(cfg.opacity)));
  ctx.fillStyle = cfg.color || '#1f1710';

  const useStroke = Boolean(cfg.strokeEnabled) && Number(cfg.strokeWidth) > 0;
  if (useStroke) {
    ctx.strokeStyle = cfg.strokeColor || '#000000';
    ctx.lineWidth = Number(cfg.strokeWidth) * (W / 1500);
  }

  if (cfg.shadowEnabled) {
    ctx.shadowColor = cfg.shadowColor || 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = (Number(cfg.shadowBlur) || 0) * (W / 1500);
    ctx.shadowOffsetX = (Number(cfg.shadowOffsetX) || 0) * (W / 1500);
    ctx.shadowOffsetY = (Number(cfg.shadowOffsetY) || 0) * (W / 1500);
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  const step = fontSize * lineHeightRatio;
  let startY = y + h / 2 - ((lines.length - 1) * step) / 2;
  if (cfg.valign === 'top') {
    startY = y + fontSize / 2;
  } else if (cfg.valign === 'bottom') {
    startY = y + h - fontSize / 2 - (lines.length - 1) * step;
  }

  const align = cfg.align || 'center';
  lines.forEach((line, idx) => {
    drawTextLine(ctx, line, x, startY + idx * step, w, align, spacing, useStroke);
  });

  ctx.restore();
}

export function getHandles(box, W, H) {
  const [x, y, w, h] = boxToPx(box, W, H);
  return [
    { id: 'nw', x, y },
    { id: 'n', x: x + w / 2, y },
    { id: 'ne', x: x + w, y },
    { id: 'e', x: x + w, y: y + h / 2 },
    { id: 'se', x: x + w, y: y + h },
    { id: 's', x: x + w / 2, y: y + h },
    { id: 'sw', x, y: y + h },
    { id: 'w', x, y: y + h / 2 },
  ];
}

export function renderCard(canvas, { versao = state.versao, showGuides = state.showGuides } = {}) {
  const ctx = canvas.getContext('2d');
  const card = getCurrentCard();
  const layout = getLayout(versao);
  const tpl = resolveTemplate(versao, card);
  const transform = getArtTransform(versao);

  const W = tpl && tpl.img ? Math.max(1200, tpl.img.naturalWidth) : 1500;
  const H = tpl && tpl.img ? Math.round(W * tpl.img.naturalHeight / tpl.img.naturalWidth) : 2100;

  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  // Fundo 100% transparente
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const overflows = [];

  // =========================================================
  // CAMADA 1: ARTE LIMPA (sem mascara flood-fill, puro clip na caixa arte)
  // =========================================================
  const artBox = layout.arte;
  if (state.currentArte && state.currentArte.img && artBox && artBox.visible !== false) {
    const img = state.currentArte.img;
    const [ax, ay, aw, ah] = boxToPx(artBox, W, H);
    const rad = (Number(artBox.radius) || 0) * Math.min(aw, ah) / 100;

    const baseScale = Math.max(aw / img.naturalWidth, ah / img.naturalHeight);
    const zoom = Math.max(0.25, Number(transform.zoom) || 1);
    const drawW = img.naturalWidth * baseScale * zoom;
    const drawH = img.naturalHeight * baseScale * zoom;

    const drawX = ax + (aw - drawW) / 2 + (Number(transform.panX) || 0);
    const drawY = ay + (ah - drawH) / 2 + (Number(transform.panY) || 0);

    ctx.save();
    roundedRectPath(ctx, ax, ay, aw, ah, rad);
    ctx.clip();
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // =========================================================
  // CAMADA 2: TEMPLATE PNG TRANSPARENTE (por cima da arte)
  // =========================================================
  if (tpl && tpl.img) {
    ctx.drawImage(tpl.img, 0, 0, W, H);
  }

  // =========================================================
  // CAMADA 3: TEXTOS (sem contorno branco automatico)
  // =========================================================
  if (card) {
    for (const field of TEXT_FIELDS) {
      drawTextField(ctx, card[field], field, layout[field], W, H, overflows);
    }
  }

  // =========================================================
  // CAMADA 4 (APENAS PREVIEW): GUIAS E 8 ALCAS DE REDIMENSIONAMENTO
  // =========================================================
  if (showGuides) {
    ctx.save();
    ctx.font = `600 ${Math.round(W * 0.016)}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    for (const [key, box] of Object.entries(layout)) {
      if (!box || box.visible === false) continue;
      const [x, y, w, h] = boxToPx(box, W, H);
      const isSelected = key === state.selectedField;
      ctx.strokeStyle = isSelected ? '#ffd34d' : (key === 'arte' ? '#5ef29d' : '#5cd0ff');
      ctx.lineWidth = isSelected ? Math.max(4, W * 0.004) : Math.max(2, W * 0.0018);
      ctx.setLineDash(key === 'arte' && !isSelected ? [12, 8] : []);
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillText(key, x + 8, y + 6);

      if (isSelected) {
        ctx.setLineDash([]);
        const size = Math.max(14, W * 0.013);
        for (const hnd of getHandles(box, W, H)) {
          ctx.fillStyle = '#111518';
          ctx.fillRect(hnd.x - size / 2, hnd.y - size / 2, size, size);
          ctx.strokeStyle = '#ffd34d';
          ctx.lineWidth = Math.max(3, W * 0.0025);
          ctx.strokeRect(hnd.x - size / 2, hnd.y - size / 2, size, size);
        }
      }
    }
    ctx.restore();
  }

  state.overflowFields = overflows;
  return { W, H, overflows, tpl };
}

export function renderExportDataUrl(canvas, { versao = state.versao, trim = state.trimExport } = {}) {
  renderCard(canvas, { versao, showGuides: false });

  if (!trim) {
    return canvas.toDataURL('image/png');
  }

  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, W, H).data;

  let minX = W;
  let minY = H;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = data[(y * W + x) * 4 + 3];
      if (a > 2) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return canvas.toDataURL('image/png');
  }

  const outW = maxX - minX + 1;
  const outH = maxY - minY + 1;
  const tmp = document.createElement('canvas');
  tmp.width = outW;
  tmp.height = outH;
  tmp.getContext('2d').drawImage(canvas, minX, minY, outW, outH, 0, 0, outW, outH);
  return tmp.toDataURL('image/png');
}

export function getTemplateBoundsPercent(tpl) {
  if (!tpl || !tpl.img) return null;
  const img = tpl.img;
  const sampleW = 300;
  const sampleH = Math.max(1, Math.round(sampleW * img.naturalHeight / img.naturalWidth));
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, sampleW, sampleH);
  const d = g.getImageData(0, 0, sampleW, sampleH).data;

  let minX = sampleW, minY = sampleH, maxX = -1, maxY = -1;
  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      if (d[(y * sampleW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return null;
  return {
    x: Number(((minX / sampleW) * 100).toFixed(1)),
    y: Number(((minY / sampleH) * 100).toFixed(1)),
    w: Number((((maxX - minX + 1) / sampleW) * 100).toFixed(1)),
    h: Number((((maxY - minY + 1) / sampleH) * 100).toFixed(1)),
  };
}
