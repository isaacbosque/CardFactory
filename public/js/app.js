import {
  TIPOS, TIERS, FACS, VERSOES, ACENTO, CAMPOS, TEXT_FIELDS, FONTES_BASE,
  norm, cloneLayout,
} from './config.js';
import { parseCardsJson, buildExportJson } from './parser.js';
import * as api from './api.js';
import {
  state, getCurrentCard, getLayout, saveLayoutsLocal, resetCurrentLayout,
  saveTemplateMeta, inferTemplateMeta, resolveTemplate, getArtTransform,
} from './state.js';
import { renderCard, renderExportDataUrl, getTemplateBoundsPercent } from './renderer.js';
import { bindCanvasInteractions } from './interactions.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');

// ---------------------------------------------------------
// Utilitarios de imagem / download / notificacao
// ---------------------------------------------------------
function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao decodificar imagem: ' + url));
    img.src = url + (url.startsWith('data:') || url.startsWith('blob:') ? '' : `?t=${Date.now()}`);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('Falha ao ler arquivo local.'));
    fr.readAsDataURL(file);
  });
}

function showToast(msg, isError = false) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? 'toast show err' : 'toast show';
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.className = 'toast';
  }, 3800);
}

function fillSelect(el, entries, includeEmpty = null) {
  const options = [];
  if (includeEmpty !== null) {
    options.push(new Option(includeEmpty, ''));
  }
  for (const [val, label] of Object.entries(entries)) {
    options.push(new Option(label, val));
  }
  el.replaceChildren(...options);
}

function downloadBlobUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function makeExportFileName(card, versao) {
  const baseId = card ? (card.id || card.nome || 'carta') : 'carta';
  const slug = norm(baseId).replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'carta';
  return `${slug}_${versao}.png`;
}

// ---------------------------------------------------------
// Carregamento de fontes de input/fontes/
// ---------------------------------------------------------
async function registerCustomFonts(fontesDisk) {
  state.customFonts = [];
  for (const f of fontesDisk) {
    try {
      const face = new FontFace(f.family, `url("${f.url}")`);
      await face.load();
      document.fonts.add(face);
      state.customFonts.push(f);
    } catch (err) {
      console.warn('Erro ao carregar fonte:', f.name, err);
    }
  }
  renderFontSelects();
  renderFontList();
}

function renderFontSelects() {
  const allFonts = [...FONTES_BASE, ...state.customFonts.map((f) => f.family)];
  const unique = [...new Set(allFonts)];
  const sel = $('fieldFont');
  const prev = sel.value;
  sel.replaceChildren(...unique.map((name) => new Option(name, name)));
  if (unique.includes(prev)) sel.value = prev;
}

function renderFontList() {
  const box = $('listaFontes');
  if (!state.customFonts.length) {
    box.innerHTML = '<p class="muted">Nenhuma fonte em <code>input/fontes/</code>. Coloque arquivos <code>.ttf/.otf/.woff2</code> na pasta ou envie acima.</p>';
    return;
  }
  box.replaceChildren(...state.customFonts.map((f) => {
    const row = document.createElement('div');
    row.className = 'font-item';
    row.innerHTML = `<strong>${f.family}</strong><span style="font-family:'${f.family}',serif">Aa Bb Cc 0123456789</span><small>${f.name}</small>`;
    return row;
  }));
}

// ---------------------------------------------------------
// Carregamento de templates de input/templates/
// ---------------------------------------------------------
async function hydrateTemplates(templatesDisk) {
  const loaded = [];
  for (const item of templatesDisk) {
    try {
      const img = await loadImageFromUrl(item.url);
      const meta = inferTemplateMeta(item);
      loaded.push({
        id: item.id,
        name: item.name,
        relPath: item.relPath,
        url: item.url,
        img,
        versao: meta.versao,
        tipo: meta.tipo,
        tier: meta.tier,
        fac: meta.fac,
      });
    } catch (err) {
      console.warn('Falha ao carregar template:', item.relPath, err);
    }
  }
  state.templates = loaded;
  renderTemplateSelectors();
  renderTemplateList();
}

function renderTemplateSelectors() {
  const sel = $('manualTemplate');
  const current = state.manualTemplate[state.versao] || '';
  const options = [new Option('Automático (Versão + Tipo + Raridade + Facção)', '')];
  for (const t of state.templates) {
    const tag = t.versao === 'fullart' ? '[Full Art]' : '[Normal]';
    options.push(new Option(`${tag} ${t.name}`, t.id));
  }
  sel.replaceChildren(...options);
  sel.value = state.templates.some((t) => t.id === current) ? current : '';
}

function renderTemplateList() {
  const box = $('listaTemplates');
  if (!state.templates.length) {
    box.innerHTML = '<p class="muted">Nenhum template PNG encontrado em <code>input/templates/normal/</code> ou <code>input/templates/fullart/</code>.</p>';
    return;
  }

  box.replaceChildren(...state.templates.map((t) => {
    const wrap = document.createElement('div');
    wrap.className = 'tpl-item';

    const head = document.createElement('div');
    head.className = 'tpl-head';
    head.innerHTML = `<strong>${t.name}</strong><span class="badge ${t.versao}">${VERSOES[t.versao]}</span>`;

    const grid = document.createElement('div');
    grid.className = 'tpl-grid';

    const makeMetaSelect = (key, dict, emptyLabel) => {
      const s = document.createElement('select');
      fillSelect(s, dict, emptyLabel);
      s.value = t[key] || '';
      s.addEventListener('change', () => {
        t[key] = s.value;
        saveTemplateMeta(t.relPath, {
          versao: t.versao,
          tipo: t.tipo,
          tier: t.tier,
          fac: t.fac,
        });
        renderTemplateSelectors();
        redraw();
      });
      return s;
    };

    grid.append(
      makeMetaSelect('versao', VERSOES, null),
      makeMetaSelect('tipo', TIPOS, 'Qualquer tipo'),
      makeMetaSelect('tier', TIERS, 'Qualquer tier'),
      makeMetaSelect('fac', FACS, 'Qualquer facção')
    );

    wrap.append(head, grid);
    return wrap;
  }));
}

// ---------------------------------------------------------
// Artes em input/artes/ e auto-match por ID da carta
// ---------------------------------------------------------
function findMatchingDiskArt(card) {
  if (!card || !card.id || !state.artesDisk.length) return null;
  const idNorm = norm(card.id);
  const nameNorm = norm(card.nome);
  return (
    state.artesDisk.find((a) => norm(a.name).includes(idNorm)) ||
    (nameNorm ? state.artesDisk.find((a) => norm(a.name).includes(nameNorm)) : null) ||
    null
  );
}

function renderDiskArtSelect() {
  const sel = $('selectArteDisco');
  const prev = sel.value;
  const opts = [new Option(`-- Escolher de input/artes/ (${state.artesDisk.length}) --`, '')];
  for (const a of state.artesDisk) {
    opts.push(new Option(a.relPath, a.url));
  }
  sel.replaceChildren(...opts);
  if (state.currentArte && state.currentArte.fromDisk) {
    sel.value = state.currentArte.url;
  } else if (state.artesDisk.some((a) => a.url === prev)) {
    sel.value = prev;
  }
}

async function applyDiskArt(artEntry, silent = false) {
  if (!artEntry) return;
  try {
    const img = await loadImageFromUrl(artEntry.url);
    state.currentArte = {
      name: artEntry.name,
      url: artEntry.url,
      img,
      fromDisk: true,
    };
    updateArtStatusUi();
    redraw();
    if (!silent) showToast(`Arte carregada: ${artEntry.name}`);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function applyLocalArtFile(file) {
  if (!file) return;
  try {
    const dataUrl = await readFileAsDataUrl(file);
    const img = await loadImageFromUrl(dataUrl);
    state.currentArte = {
      name: file.name || 'arte_colada.png',
      url: dataUrl,
      dataUrl,
      img,
      fromDisk: false,
    };
    state.artTransform[state.versao] = { zoom: 1, panX: 0, panY: 0 };
    updateArtStatusUi();
    syncArtControls();
    redraw();
    showToast(`Arte carregada na camada base (${img.naturalWidth}x${img.naturalHeight}px).`);
  } catch (err) {
    showToast('Erro ao abrir arte: ' + err.message, true);
  }
}

function updateArtStatusUi() {
  const preview = $('arteThumb');
  const info = $('arteInfo');
  const btnSave = $('btnSalvarArteDisco');
  const btnRem = $('btnRemoverArte');

  if (state.currentArte && state.currentArte.img) {
    preview.src = state.currentArte.url;
    preview.style.display = 'block';
    const { naturalWidth: w, naturalHeight: h } = state.currentArte.img;
    info.textContent = `${state.currentArte.name} (${w} × ${h}px)`;
    btnSave.disabled = Boolean(state.currentArte.fromDisk);
    btnRem.disabled = false;
  } else {
    preview.removeAttribute('src');
    preview.style.display = 'none';
    info.textContent = 'Nenhuma arte carregada.';
    btnSave.disabled = true;
    btnRem.disabled = true;
  }
  renderDiskArtSelect();
}

function syncArtControls() {
  const tf = getArtTransform();
  $('zoomRange').value = tf.zoom;
  $('zoomNum').value = tf.zoom;
}

// ---------------------------------------------------------
// Lote JSON & Editor de Texto
// ---------------------------------------------------------
function loadJsonTextIntoState(text, filename = '') {
  try {
    const parsed = parseCardsJson(text);
    state.batch = parsed;
    state.currentDataFile = filename || state.currentDataFile;
    state.selectedIndex = parsed.cards.length ? 0 : -1;
    renderBatchList();
    selectCard(state.selectedIndex, true);
    showToast(`JSON carregado: ${parsed.cards.length} carta(s).`);
  } catch (err) {
    showToast('JSON inválido: ' + err.message, true);
  }
}

function getFilteredCards() {
  const q = norm(state.filters.search);
  return state.batch.cards.filter((c) => {
    if (state.filters.fac && c.fac !== state.filters.fac) return false;
    if (state.filters.tier && c.tier !== state.filters.tier) return false;
    if (state.filters.tipo && c.tipo !== state.filters.tipo) return false;
    if (q) {
      const hay = norm(`${c.id} ${c.nome} ${c.subtipo} ${c.texto}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderBatchList() {
  const listEl = $('listaCartas');
  const filtered = getFilteredCards();
  $('batchCounter').textContent = `${filtered.length} / ${state.batch.cards.length} cartas`;

  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted">Nenhuma carta corresponde ao filtro.</p>';
    return;
  }

  listEl.replaceChildren(...filtered.map((card) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card-row' + (card._index === state.selectedIndex ? ' active' : '');
    const hasDiskArt = Boolean(findMatchingDiskArt(card));
    btn.innerHTML = `
      <span class="card-id">${card.id}</span>
      <span class="card-name">${card.nome || '(Sem nome)'}</span>
      <span class="card-tags">
        ${hasDiskArt ? '<span class="dot art" title="Arte encontrada em input/artes/"></span>' : ''}
        ${card._edited ? '<span class="dot edit" title="Editada"></span>' : ''}
      </span>
    `;
    btn.addEventListener('click', () => selectCard(card._index, true));
    return btn;
  }));
}

async function selectCard(index, tryAutoArt = false) {
  if (index < 0 || index >= state.batch.cards.length) {
    state.selectedIndex = -1;
    syncCardEditor();
    redraw();
    return;
  }
  state.selectedIndex = index;
  const card = getCurrentCard();
  syncCardEditor();
  renderBatchList();

  if (tryAutoArt) {
    const matched = findArtStrict(card);
    if (matched) {
      await applyDiskArt(matched, true);
    }
  }
  redraw();
}

function syncCardEditor() {
  const card = getCurrentCard();
  const disabled = !card;
  const ids = [
    'edId', 'edCusto', 'edNome', 'edTipo', 'edTier', 'edFac',
    'edLinha', 'edRaridade', 'edAtaque', 'edDefesa', 'edTexto', 'edFlavor', 'edCodigo',
  ];
  for (const id of ids) {
    $(id).disabled = disabled;
  }
  $('btnRestaurarCarta').disabled = disabled;

  if (!card) {
    for (const id of ids) $(id).value = '';
    return;
  }

  $('edId').value = card.id;
  $('edCusto').value = card.custo;
  $('edNome').value = card.nome;
  $('edTipo').value = card.tipo;
  $('edTier').value = card.tier;
  $('edFac').value = card.fac;
  $('edLinha').value = card.linha;
  $('edRaridade').value = card.raridade;
  $('edAtaque').value = card.ataque;
  $('edDefesa').value = card.defesa;
  $('edTexto').value = card.texto;
  $('edFlavor').value = card.flavor;
  $('edCodigo').value = card.codigo;
}

function bindCardEditor() {
  const map = [
    ['edId', 'id'],
    ['edCusto', 'custo'],
    ['edNome', 'nome'],
    ['edLinha', 'linha'],
    ['edRaridade', 'raridade'],
    ['edAtaque', 'ataque'],
    ['edDefesa', 'defesa'],
    ['edTexto', 'texto'],
    ['edFlavor', 'flavor'],
    ['edCodigo', 'codigo'],
  ];

  for (const [elId, prop] of map) {
    $(elId).addEventListener('input', () => {
      const card = getCurrentCard();
      if (!card) return;
      card[prop] = $(elId).value;
      card._edited = true;
      renderBatchList();
      redraw();
    });
  }

  for (const [elId, prop] of [['edTipo', 'tipo'], ['edTier', 'tier'], ['edFac', 'fac']]) {
    $(elId).addEventListener('change', () => {
      const card = getCurrentCard();
      if (!card) return;
      card[prop] = $(elId).value;
      card._edited = true;
      if (prop === 'tier') {
        card.raridade = (TIERS[card.tier] || '').toUpperCase();
        $('edRaridade').value = card.raridade;
      }
      card.codigo = [card.id, (TIERS[card.tier] || '').toUpperCase(), (FACS[card.fac] || '').toUpperCase()].filter(Boolean).join(' • ');
      $('edCodigo').value = card.codigo;
      renderBatchList();
      redraw();
    });
  }

  $('btnRestaurarCarta').addEventListener('click', () => {
    const idx = state.selectedIndex;
    if (idx < 0 || !state.batch.originals[idx]) return;
    state.batch.cards[idx] = JSON.parse(JSON.stringify(state.batch.originals[idx]));
    syncCardEditor();
    renderBatchList();
    redraw();
    showToast('Textos da carta restaurados para o original.');
  });
}

// ---------------------------------------------------------
// Controles de Layout, Cores e Efeitos (Aba 1)
// ---------------------------------------------------------
function syncLayoutInspector() {
  const field = state.selectedField;
  const layout = getLayout();
  const cfg = layout[field];
  if (!cfg) return;

  $('selectCampo').value = field;
  $('fieldVisible').checked = cfg.visible !== false;

  const setNumAndRange = (numId, rangeId, val) => {
    const v = Number(val) || 0;
    $(numId).value = v;
    $(rangeId).value = v;
  };

  setNumAndRange('boxX', 'boxXRange', cfg.x);
  setNumAndRange('boxY', 'boxYRange', cfg.y);
  setNumAndRange('boxW', 'boxWRange', cfg.w);
  setNumAndRange('boxH', 'boxHRange', cfg.h);

  const isArt = field === 'arte';
  $('painelArteExtras').style.display = isArt ? 'block' : 'none';
  $('painelTextoExtras').style.display = isArt ? 'none' : 'block';

  if (isArt) {
    setNumAndRange('arteRadius', 'arteRadiusRange', cfg.radius || 0);
  } else {
    renderFontSelects();
    $('fieldFont').value = cfg.font || 'Alegreya';
    $('fieldMaxSize').value = cfg.maxSize ?? 3.2;
    $('fieldWeight').value = String(cfg.weight || '400');
    $('fieldItalic').checked = Boolean(cfg.italic);
    $('fieldUpper').checked = Boolean(cfg.uppercase);
    $('fieldAlign').value = cfg.align || 'center';
    $('fieldValign').value = cfg.valign || 'middle';
    $('fieldLineHeight').value = cfg.lineHeight ?? 1.18;
    $('fieldLetterSpacing').value = cfg.letterSpacing ?? 0;

    $('fieldColor').value = cfg.color || '#1f1710';
    $('fieldColorHex').value = cfg.color || '#1f1710';
    $('fieldOpacity').value = Math.round((cfg.opacity === undefined ? 1 : cfg.opacity) * 100);

    $('fieldStrokeEnabled').checked = Boolean(cfg.strokeEnabled);
    $('fieldStrokeColor').value = cfg.strokeColor || '#000000';
    $('fieldStrokeWidth').value = cfg.strokeWidth ?? 0;

    $('fieldShadowEnabled').checked = Boolean(cfg.shadowEnabled);
    $('fieldShadowColor').value = cfg.shadowColor || '#000000';
    $('fieldShadowBlur').value = cfg.shadowBlur ?? 0;
    $('fieldShadowX').value = cfg.shadowOffsetX ?? 0;
    $('fieldShadowY').value = cfg.shadowOffsetY ?? 0;
  }
}

function bindLayoutInspector() {
  $('selectCampo').addEventListener('change', () => {
    state.selectedField = $('selectCampo').value;
    syncLayoutInspector();
    redraw();
  });

  $('fieldVisible').addEventListener('change', () => {
    getLayout()[state.selectedField].visible = $('fieldVisible').checked;
    saveLayoutsLocal();
    redraw();
  });

  const bindPair = (numId, rangeId, prop, minVal = -50) => {
    const apply = (raw) => {
      const v = parseFloat(raw);
      if (Number.isNaN(v)) return;
      const clamped = Math.max(minVal, v);
      getLayout()[state.selectedField][prop] = Number(clamped.toFixed(1));
      $(numId).value = clamped;
      $(rangeId).value = clamped;
      saveLayoutsLocal();
      redraw();
    };
    $(numId).addEventListener('input', () => apply($(numId).value));
    $(rangeId).addEventListener('input', () => apply($(rangeId).value));
  };

  bindPair('boxX', 'boxXRange', 'x', -50);
  bindPair('boxY', 'boxYRange', 'y', -50);
  bindPair('boxW', 'boxWRange', 'w', 1);
  bindPair('boxH', 'boxHRange', 'h', 1);
  bindPair('arteRadius', 'arteRadiusRange', 'radius', 0);

  $('btnAjustarArteTemplate').addEventListener('click', () => {
    const tpl = resolveTemplate(state.versao, getCurrentCard());
    const bounds = getTemplateBoundsPercent(tpl);
    if (!bounds) {
      showToast('Carregue um template PNG primeiro para ajustar a caixa da arte.', true);
      return;
    }
    const art = getLayout().arte;
    art.x = bounds.x;
    art.y = bounds.y;
    art.w = bounds.w;
    art.h = bounds.h;
    saveLayoutsLocal();
    syncLayoutInspector();
    redraw();
    showToast('Caixa da arte ajustada aos limites do template.');
  });

  const bindTextProp = (elId, prop, parser = (v) => v) => {
    const ev = $(elId).type === 'checkbox' || $(elId).tagName === 'SELECT' ? 'change' : 'input';
    $(elId).addEventListener(ev, () => {
      const cfg = getLayout()[state.selectedField];
      if (!cfg || state.selectedField === 'arte') return;
      const raw = $(elId).type === 'checkbox' ? $(elId).checked : $(elId).value;
      cfg[prop] = parser(raw);
      saveLayoutsLocal();
      redraw();
    });
  };

  bindTextProp('fieldFont', 'font');
  bindTextProp('fieldMaxSize', 'maxSize', (v) => Math.max(0.8, parseFloat(v) || 3));
  bindTextProp('fieldWeight', 'weight');
  bindTextProp('fieldItalic', 'italic', Boolean);
  bindTextProp('fieldUpper', 'uppercase', Boolean);
  bindTextProp('fieldAlign', 'align');
  bindTextProp('fieldValign', 'valign');
  bindTextProp('fieldLineHeight', 'lineHeight', (v) => Math.max(0.8, parseFloat(v) || 1.18));
  bindTextProp('fieldLetterSpacing', 'letterSpacing', (v) => parseFloat(v) || 0);
  bindTextProp('fieldOpacity', 'opacity', (v) => Math.max(0, Math.min(1, (parseFloat(v) || 100) / 100)));

  $('fieldColor').addEventListener('input', () => {
    const cfg = getLayout()[state.selectedField];
    if (!cfg || state.selectedField === 'arte') return;
    cfg.color = $('fieldColor').value;
    $('fieldColorHex').value = cfg.color;
    saveLayoutsLocal();
    redraw();
  });

  $('fieldColorHex').addEventListener('input', () => {
    const val = $('fieldColorHex').value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(val)) return;
    const cfg = getLayout()[state.selectedField];
    if (!cfg || state.selectedField === 'arte') return;
    cfg.color = val;
    $('fieldColor').value = val;
    saveLayoutsLocal();
    redraw();
  });

  bindTextProp('fieldStrokeEnabled', 'strokeEnabled', Boolean);
  bindTextProp('fieldStrokeColor', 'strokeColor');
  bindTextProp('fieldStrokeWidth', 'strokeWidth', (v) => Math.max(0, parseFloat(v) || 0));

  bindTextProp('fieldShadowEnabled', 'shadowEnabled', Boolean);
  bindTextProp('fieldShadowColor', 'shadowColor');
  bindTextProp('fieldShadowBlur', 'shadowBlur', (v) => Math.max(0, parseFloat(v) || 0));
  bindTextProp('fieldShadowX', 'shadowOffsetX', (v) => parseFloat(v) || 0);
  bindTextProp('fieldShadowY', 'shadowOffsetY', (v) => parseFloat(v) || 0);

  $('btnAplicarEstiloTodos').addEventListener('click', () => {
    if (state.selectedField === 'arte') {
      showToast('Selecione um campo de texto antes de aplicar a todos.', true);
      return;
    }
    const layout = getLayout();
    const src = layout[state.selectedField];
    for (const key of TEXT_FIELDS) {
      layout[key].color = src.color;
      layout[key].opacity = src.opacity;
      layout[key].strokeEnabled = src.strokeEnabled;
      layout[key].strokeColor = src.strokeColor;
      layout[key].strokeWidth = src.strokeWidth;
      layout[key].shadowEnabled = src.shadowEnabled;
      layout[key].shadowColor = src.shadowColor;
      layout[key].shadowBlur = src.shadowBlur;
      layout[key].shadowOffsetX = src.shadowOffsetX;
      layout[key].shadowOffsetY = src.shadowOffsetY;
    }
    saveLayoutsLocal();
    redraw();
    showToast('Cor, contorno e sombra aplicados a todos os campos de texto.');
  });

  $('btnResetLayout').addEventListener('click', () => {
    resetCurrentLayout();
    syncLayoutInspector();
    redraw();
    showToast(`Layout padrão restaurado para ${VERSOES[state.versao]}.`);
  });
}

// ---------------------------------------------------------
// Presets (salvos na pasta presets/)
// ---------------------------------------------------------
function renderPresetsList() {
  const sel = $('selectPreset');
  const prev = state.selectedPresetId || sel.value;
  const opts = [new Option('-- Selecionar preset salvo --', '')];
  for (const p of state.presets) {
    const tag = p.data?.versao === 'fullart' ? '[Full Art]' : '[Normal]';
    opts.push(new Option(`${tag} ${p.name}`, p.id));
  }
  sel.replaceChildren(...opts);
  if (state.presets.some((p) => p.id === prev)) {
    sel.value = prev;
    state.selectedPresetId = prev;
  } else {
    state.selectedPresetId = '';
  }

  const hasSel = Boolean(state.selectedPresetId);
  $('btnCarregarPreset').disabled = !hasSel;
  $('btnAtualizarPreset').disabled = !hasSel;
  $('btnExcluirPreset').disabled = !hasSel;
}

function bindPresets() {
  $('selectPreset').addEventListener('change', () => {
    state.selectedPresetId = $('selectPreset').value;
    const p = state.presets.find((x) => x.id === state.selectedPresetId);
    if (p) $('presetNome').value = p.name;
    renderPresetsList();
  });

  $('btnCarregarPreset').addEventListener('click', () => {
    const p = state.presets.find((x) => x.id === state.selectedPresetId);
    if (!p || !p.data || !p.data.layout) return;
    const targetVersao = p.data.versao === 'fullart' ? 'fullart' : 'normal';
    setVersao(targetVersao);
    state.layouts[targetVersao] = cloneLayout(p.data.layout);
    saveLayoutsLocal();
    syncLayoutInspector();
    redraw();
    showToast(`Preset "${p.name}" aplicado.`);
  });

  $('btnSalvarPreset').addEventListener('click', async () => {
    const name = $('presetNome').value.trim();
    if (!name) {
      showToast('Digite um nome para o novo preset.', true);
      return;
    }
    try {
      const res = await api.savePreset({
        name,
        data: {
          versao: state.versao,
          layout: cloneLayout(getLayout()),
        },
      });
      await refreshWorkspace(false);
      state.selectedPresetId = res.preset.id;
      renderPresetsList();
      showToast(`Preset salvo em ${res.savedPath}`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('btnAtualizarPreset').addEventListener('click', async () => {
    const p = state.presets.find((x) => x.id === state.selectedPresetId);
    if (!p) return;
    try {
      const name = $('presetNome').value.trim() || p.name;
      const res = await api.savePreset({
        id: p.id,
        name,
        builtin: p.builtin,
        data: {
          versao: state.versao,
          layout: cloneLayout(getLayout()),
        },
      });
      await refreshWorkspace(false);
      state.selectedPresetId = res.preset.id;
      renderPresetsList();
      showToast(`Preset atualizado em ${res.savedPath}`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('btnExcluirPreset').addEventListener('click', async () => {
    const p = state.presets.find((x) => x.id === state.selectedPresetId);
    if (!p) return;
    try {
      await api.deletePreset(p.id);
      state.selectedPresetId = '';
      $('presetNome').value = '';
      await refreshWorkspace(false);
      showToast(`Preset "${p.name}" excluído.`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('btnExportarPreset').addEventListener('click', () => {
    const name = $('presetNome').value.trim() || `preset_${state.versao}`;
    const payload = {
      name,
      data: { versao: state.versao, layout: cloneLayout(getLayout()) },
    };
    const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    downloadBlobUrl(blobUrl, norm(name).replace(/[^a-z0-9_-]+/g, '_') + '.json');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  });

  $('inputImportarPreset').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const layout = parsed.data?.layout || parsed.layout;
      const versao = (parsed.data?.versao || parsed.versao) === 'fullart' ? 'fullart' : 'normal';
      if (!layout) throw new Error('Arquivo sem estrutura de layout.');
      const res = await api.savePreset({
        name: parsed.name || f.name.replace(/\.json$/i, ''),
        data: { versao, layout },
      });
      await refreshWorkspace(false);
      state.selectedPresetId = res.preset.id;
      setVersao(versao);
      state.layouts[versao] = cloneLayout(layout);
      saveLayoutsLocal();
      syncLayoutInspector();
      renderPresetsList();
      redraw();
      showToast(`Preset importado em ${res.savedPath}`);
    } catch (err) {
      showToast('Erro ao importar preset: ' + err.message, true);
    }
    e.target.value = '';
  });
}

// ---------------------------------------------------------
// Renderizacao principal & Status
// ---------------------------------------------------------
function redraw() {
  const card = getCurrentCard();
  document.documentElement.style.setProperty('--ac', ACENTO[card ? card.fac : 'neutro'] || '#a9a48f');

  const { overflows, tpl } = renderCard(canvas);
  const warnings = [];

  if (!state.currentArte) {
    warnings.push({ type: 'warn', text: 'Nenhuma arte limpa carregada (envie ou coloque em input/artes/).' });
  }
  if (!tpl) {
    const desc = card ? `${VERSOES[state.versao]} / ${TIPOS[card.tipo]} / ${TIERS[card.tier]} / ${FACS[card.fac]}` : VERSOES[state.versao];
    warnings.push({ type: 'warn', text: `Nenhum template PNG encontrado para ${desc}. Coloque em input/templates/${state.versao}/ ou escolha manualmente.` });
  }
  if (!card) {
    warnings.push({ type: 'warn', text: 'Nenhuma carta selecionada. Carregue um JSON em input/data/ ou cole abaixo.' });
  }
  if (overflows.length) {
    warnings.push({ type: 'err', text: `Texto excedeu a caixa em: ${overflows.join(', ')}. Aumente a caixa ou reduza o tamanho.` });
  }

  const msgs = $('mensagens');
  msgs.replaceChildren(...warnings.map((w) => {
    const p = document.createElement('p');
    p.className = w.type;
    p.textContent = w.text;
    return p;
  }));

  const hasContent = Boolean(state.currentArte || tpl || card);
  $('btnSalvarOutput').disabled = !hasContent;
  $('btnSalvarAmbas').disabled = !hasContent;
  $('btnBaixarPng').disabled = !hasContent;

  const tplNormal = resolveTemplate('normal', card);
  const tplFull = resolveTemplate('fullart', card);
  $('badgeNormal').textContent = tplNormal ? 'OK' : '—';
  $('badgeNormal').className = tplNormal ? 'mini-badge ok' : 'mini-badge';
  $('badgeFullart').textContent = tplFull ? 'OK' : '—';
  $('badgeFullart').className = tplFull ? 'mini-badge ok' : 'mini-badge';
}

function setVersao(versao) {
  state.versao = versao === 'fullart' ? 'fullart' : 'normal';
  $('btnVersaoNormal').classList.toggle('active', state.versao === 'normal');
  $('btnVersaoFullart').classList.toggle('active', state.versao === 'fullart');
  renderTemplateSelectors();
  syncArtControls();
  syncLayoutInspector();
  redraw();
}

// ---------------------------------------------------------
// Varredura do Workspace (input/, presets/, output/)
// ---------------------------------------------------------
async function refreshWorkspace(autoLoadFirstJson = true) {
  try {
    const data = await api.scanWorkspace();
    state.dataFiles = data.dataFiles;
    state.artesDisk = data.artes;
    state.presets = data.presets;
    state.outputCount = data.outputCount;

    // Select de JSONs em input/data/
    const selJson = $('selectDataDisco');
    const prevJson = state.currentDataFile || selJson.value;
    selJson.replaceChildren(
      new Option(`-- Arquivos em input/data/ (${data.dataFiles.length}) --`, ''),
      ...data.dataFiles.map((f) => new Option(f.relPath, f.relPath))
    );
    if (data.dataFiles.some((f) => f.relPath === prevJson)) {
      selJson.value = prevJson;
    }

    // Status das pastas
    $('pastaResumo').innerHTML = `
      <span>JSONs: <b>${data.dataFiles.length}</b></span>
      <span>Artes: <b>${data.artes.length}</b></span>
      <span>Templates: <b>${data.templates.length}</b></span>
      <span>Fontes: <b>${data.fontes.length}</b></span>
      <span>Output: <b>${data.outputCount.normal}N / ${data.outputCount.fullart}FA</b></span>
    `;

    await Promise.all([
      hydrateTemplates(data.templates),
      registerCustomFonts(data.fontes),
    ]);

    renderDiskArtSelect();
    renderPresetsList();

    if (autoLoadFirstJson && !state.batch.cards.length && data.dataFiles.length) {
      const preferred = data.dataFiles.find((f) => /cartas\.json$/i.test(f.name)) || data.dataFiles[0];
      selJson.value = preferred.relPath;
      const loaded = await api.loadDataFile(preferred.relPath);
      loadJsonTextIntoState(loaded.text, preferred.relPath);
    } else {
      redraw();
    }
  } catch (err) {
    showToast('Erro ao ler pastas do servidor: ' + err.message, true);
  }
}

// ---------------------------------------------------------
// Exportacao PNG transparente (output/ e download navegador)
// ---------------------------------------------------------
function bindExports() {
  $('checkTrim').checked = state.trimExport;
  $('checkTrim').addEventListener('change', () => {
    state.trimExport = $('checkTrim').checked;
  });

  $('btnSalvarOutput').addEventListener('click', async () => {
    try {
      const card = getCurrentCard();
      const fname = makeExportFileName(card, state.versao);
      const dataUrl = renderExportDataUrl(canvas, { versao: state.versao, trim: state.trimExport });
      redraw();
      const res = await api.exportCardToDisk(fname, state.versao, dataUrl);
      await refreshWorkspace(false);
      showToast(`Salvo em ${res.savedPath}`);
    } catch (err) {
      showToast('Erro ao salvar PNG: ' + err.message, true);
    }
  });

  $('btnSalvarAmbas').addEventListener('click', async () => {
    try {
      const card = getCurrentCard();
      const saved = [];
      for (const ver of ['normal', 'fullart']) {
        const fname = makeExportFileName(card, ver);
        const dataUrl = renderExportDataUrl(canvas, { versao: ver, trim: state.trimExport });
        const res = await api.exportCardToDisk(fname, ver, dataUrl);
        saved.push(res.savedPath);
      }
      redraw();
      await refreshWorkspace(false);
      showToast(`Exportadas: ${saved.join(' e ')}`);
    } catch (err) {
      showToast('Erro ao exportar ambas versões: ' + err.message, true);
    }
  });

  $('btnBaixarPng').addEventListener('click', () => {
    const card = getCurrentCard();
    const fname = makeExportFileName(card, state.versao);
    const dataUrl = renderExportDataUrl(canvas, { versao: state.versao, trim: state.trimExport });
    redraw();
    downloadBlobUrl(dataUrl, fname);
    showToast(`Download iniciado: ${fname}`);
  });
}


// ---------------------------------------------------------
// Geracao automatica em lote (todas as cartas, Normal + Full Art)
// ---------------------------------------------------------
function artKey(s) {
  // trata - _ e espaco como o mesmo separador
  return norm(s).replace(/[-_\s]+/g, '-').replace(/^-+|-+$/g, '');
}

function findArtStrict(card) {
  if (!card || !card.id || !state.artesDisk.length) return null;
  const id = artKey(card.id);
  const stem = (a) => artKey(a.name.replace(/\.[A-Za-z0-9]+$/, ''));
  // nome do arquivo contem o ID como bloco inteiro, separado por - _ ou espaco
  const matches = state.artesDisk.filter((a) => {
    const st = stem(a);
    // o ID pode estar no inicio ou no meio do nome (ex.: AL_CV_FE_002, CF-CR-003_Nome_01_ArteLimpa)
    return ('-' + st + '-').includes('-' + id + '-');
  });
  if (matches.length) {
    // se houver varias versoes da mesma arte, prefere a "limpa"; senao a primeira em ordem alfabetica
    const sorted = [...matches].sort((x, y) => x.name.localeCompare(y.name, 'pt-BR'));
    return sorted.find((a) => /limpa|clean/.test(norm(a.name))) || sorted[0];
  }
  // plano B: nome da carta como bloco inteiro no nome do arquivo
  const nome = artKey(card.nome);
  if (nome.length >= 4) {
    return state.artesDisk.find((a) => ('-' + stem(a) + '-').includes('-' + nome + '-')) || null;
  }
  return null;
}

let batchRunning = false;

async function runBatch(dryRun) {
  if (batchRunning) return;
  const versoes = [];
  if ($('batchNormal').checked) versoes.push('normal');
  if ($('batchFullart').checked) versoes.push('fullart');
  if (!versoes.length) { showToast('Marque Normal e/ou Full Art.', true); return; }
  if (!state.batch.cards.length) { showToast('Carregue um JSON de cartas primeiro.', true); return; }

  const onlyFiltered = $('batchSoFiltradas').checked;
  const filteredIds = onlyFiltered ? new Set(getFilteredCards().map((c) => c.id)) : null;
  const cards = state.batch.cards
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => !filteredIds || filteredIds.has(c.id));

  batchRunning = true;
  const btns = ['btnBatchGerar', 'btnBatchVerificar'].map($);
  btns.forEach((b) => { b.disabled = true; });

  const prev = { index: state.selectedIndex, arte: state.currentArte, versao: state.versao };
  const ok = [];
  const semArte = [];
  const semTemplate = [];
  const estouro = [];
  const erros = [];
  const t0 = Date.now();

  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    for (let n = 0; n < cards.length; n++) {
      const { c: card, i } = cards[n];
      $('batchStatus').textContent = `${dryRun ? 'Verificando' : 'Gerando'} ${n + 1}/${cards.length}: ${card.id} — ${card.nome}`;
      state.selectedIndex = i;

      const art = findArtStrict(card);
      if (!art) { semArte.push(card.id); continue; }

      const missingTpl = versoes.filter((v) => !resolveTemplate(v, card));
      missingTpl.forEach((v) => semTemplate.push(`${card.id} (${VERSOES[v]}: ${TIPOS[card.tipo]}/${TIERS[card.tier]}/${FACS[card.fac]})`));
      const doable = versoes.filter((v) => !missingTpl.includes(v));
      if (!doable.length || dryRun) {
        if (dryRun && doable.length) ok.push(card.id);
        continue;
      }

      try {
        const img = await loadImageFromUrl(art.url);
        state.currentArte = { name: art.name, url: art.url, img, fromDisk: true };
        state.artTransform.normal = { zoom: 1, panX: 0, panY: 0 };
        state.artTransform.fullart = { zoom: 1, panX: 0, panY: 0 };

        for (const ver of doable) {
          const { overflows } = renderCard(canvas, { versao: ver, showGuides: false });
          if (overflows && overflows.length) estouro.push(`${card.id} (${VERSOES[ver]}): ${overflows.join(', ')}`);
          const dataUrl = renderExportDataUrl(canvas, { versao: ver, trim: state.trimExport });
          await api.exportCardToDisk(makeExportFileName(card, ver), ver, dataUrl);
        }
        ok.push(card.id);
      } catch (err) {
        erros.push(`${card.id}: ${err.message}`);
      }
      // deixa o navegador respirar
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    state.selectedIndex = prev.index;
    state.currentArte = prev.arte;
    state.versao = prev.versao;
    batchRunning = false;
    btns.forEach((b) => { b.disabled = false; });
    await refreshWorkspace(false);
    syncCardEditor();
    renderBatchList();
    redraw();
  }

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  $('batchStatus').textContent = `${dryRun ? 'Verificação' : 'Geração'} concluída em ${secs}s — prontas: ${ok.length}/${cards.length}`;
  const sec = (titulo, lista, cor) => lista.length
    ? `<p style="margin:6px 0 2px;color:${cor}"><b>${titulo} (${lista.length})</b></p><ul style="margin:0 0 0 18px;padding:0">${lista.map((x) => `<li>${x}</li>`).join('')}</ul>`
    : '';
  $('batchRelatorio').innerHTML =
    sec('Sem arte em input/artes/', semArte, '#e0a050') +
    sec('Sem template compatível', semTemplate, '#e0a050') +
    sec('Texto estourou a caixa', estouro, '#e07050') +
    sec('Erros', erros, '#e05050') ||
    '<p>Tudo certo, nenhum problema encontrado.</p>';
  showToast(dryRun ? 'Verificação concluída.' : `Lote concluído: ${ok.length} carta(s) em output/.`, erros.length > 0);
}

function bindBatch() {
  $('btnBatchVerificar').addEventListener('click', () => runBatch(true));
  $('btnBatchGerar').addEventListener('click', () => runBatch(false));
}

// ---------------------------------------------------------
// Bind geral da UI
// ---------------------------------------------------------
function bindTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      panels.forEach((p) => p.classList.toggle('active', p.id === target));
    });
  });
}

function bindWorkspaceControls() {
  fillSelect($('edTipo'), TIPOS);
  fillSelect($('edTier'), TIERS);
  fillSelect($('edFac'), FACS);
  fillSelect($('filtroFac'), FACS, 'Todas facções');
  fillSelect($('filtroTier'), TIERS, 'Todas raridades');
  fillSelect($('filtroTipo'), TIPOS, 'Todos tipos');
  fillSelect($('selectCampo'), CAMPOS);

  // Versao Normal / Full Art
  $('btnVersaoNormal').addEventListener('click', () => setVersao('normal'));
  $('btnVersaoFullart').addEventListener('click', () => setVersao('fullart'));

  // Guias e Template manual
  $('checkGuias').checked = state.showGuides;
  $('checkGuias').addEventListener('change', () => {
    state.showGuides = $('checkGuias').checked;
    redraw();
  });

  $('manualTemplate').addEventListener('change', () => {
    state.manualTemplate[state.versao] = $('manualTemplate').value;
    redraw();
  });

  // Navegacao de JSON / Lote
  $('selectDataDisco').addEventListener('change', async () => {
    const file = $('selectDataDisco').value;
    if (!file) return;
    try {
      const res = await api.loadDataFile(file);
      loadJsonTextIntoState(res.text, file);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('inputJsonArquivo').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const text = await f.text();
    loadJsonTextIntoState(text, f.name);
    e.target.value = '';
  });

  $('btnAplicarJsonColado').addEventListener('click', () => {
    const text = $('textareaJson').value.trim();
    if (!text) return;
    loadJsonTextIntoState(text, 'colado.json');
  });

  $('btnSalvarJsonDisco').addEventListener('click', async () => {
    if (!state.batch.cards.length) return;
    try {
      const payload = buildExportJson(state.batch);
      const fname = state.currentDataFile || 'cartas_editadas.json';
      const res = await api.saveDataFile(fname, payload);
      state.batch.cards.forEach((c) => { c._edited = false; });
      state.batch.originals = state.batch.cards.map((c) => JSON.parse(JSON.stringify(c)));
      renderBatchList();
      await refreshWorkspace(false);
      showToast(`JSON atualizado salvo em ${res.savedPath}`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('btnBaixarJson').addEventListener('click', () => {
    if (!state.batch.cards.length) return;
    const payload = buildExportJson(state.batch);
    const fname = state.currentDataFile || 'cartas_editadas.json';
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    downloadBlobUrl(url, fname);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Filtros e prev/next
  $('buscaCarta').addEventListener('input', () => {
    state.filters.search = $('buscaCarta').value;
    renderBatchList();
  });
  for (const [elId, prop] of [['filtroFac', 'fac'], ['filtroTier', 'tier'], ['filtroTipo', 'tipo']]) {
    $(elId).addEventListener('change', () => {
      state.filters[prop] = $(elId).value;
      renderBatchList();
    });
  }

  $('btnCartaAnterior').addEventListener('click', () => {
    const filtered = getFilteredCards();
    if (!filtered.length) return;
    const pos = filtered.findIndex((c) => c._index === state.selectedIndex);
    const nextPos = pos <= 0 ? filtered.length - 1 : pos - 1;
    selectCard(filtered[nextPos]._index, true);
  });

  $('btnProximaCarta').addEventListener('click', () => {
    const filtered = getFilteredCards();
    if (!filtered.length) return;
    const pos = filtered.findIndex((c) => c._index === state.selectedIndex);
    const nextPos = pos === -1 || pos >= filtered.length - 1 ? 0 : pos + 1;
    selectCard(filtered[nextPos]._index, true);
  });

  // Arte limpa
  $('selectArteDisco').addEventListener('change', () => {
    const url = $('selectArteDisco').value;
    const entry = state.artesDisk.find((a) => a.url === url);
    if (entry) applyDiskArt(entry);
  });

  $('inputArteArquivo').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) applyLocalArtFile(f);
    e.target.value = '';
  });

  $('btnSalvarArteDisco').addEventListener('click', async () => {
    if (!state.currentArte || !state.currentArte.dataUrl) return;
    try {
      const card = getCurrentCard();
      const ext = (state.currentArte.name.match(/\.(png|jpe?g|webp)$/i) || ['.png'])[0];
      const fname = card && card.id ? `${card.id}${ext}` : state.currentArte.name;
      const res = await api.uploadArte(fname, state.currentArte.dataUrl);
      await refreshWorkspace(false);
      await applyDiskArt({ name: res.name, url: res.url }, true);
      showToast(`Arte salva em ${res.savedPath}`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $('btnRemoverArte').addEventListener('click', () => {
    state.currentArte = null;
    updateArtStatusUi();
    redraw();
  });

  const applyZoom = (val) => {
    const z = Math.max(0.25, Math.min(4, parseFloat(val) || 1));
    const tf = getArtTransform();
    tf.zoom = Number(z.toFixed(2));
    $('zoomRange').value = tf.zoom;
    $('zoomNum').value = tf.zoom;
    redraw();
  };
  $('zoomRange').addEventListener('input', () => applyZoom($('zoomRange').value));
  $('zoomNum').addEventListener('input', () => applyZoom($('zoomNum').value));

  $('btnCentrarArte').addEventListener('click', () => {
    state.artTransform[state.versao] = { zoom: 1, panX: 0, panY: 0 };
    syncArtControls();
    redraw();
  });

  $('btnCopiarEnquadramento').addEventListener('click', () => {
    const other = state.versao === 'normal' ? 'fullart' : 'normal';
    state.artTransform[other] = { ...getArtTransform() };
    showToast(`Enquadramento copiado para ${VERSOES[other]}.`);
  });

  // Drag & Drop e Ctrl+V de imagem
  const dropZone = $('dropArte');
  const handleDrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file && (/^image\//.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name))) {
      applyLocalArtFile(file);
    }
  };
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', handleDrop);
  canvas.addEventListener('dragover', (e) => e.preventDefault());
  canvas.addEventListener('drop', handleDrop);

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          applyLocalArtFile(file);
          break;
        }
      }
    }
  });

  // Upload de templates e fontes direto para input/
  $('btnReescanear').addEventListener('click', () => {
    refreshWorkspace(false).then(() => showToast('Pastas input/ e presets/ reescaneadas.'));
  });

  $('inputUploadTemplates').addEventListener('change', async (e) => {
    const versao = $('uploadTemplateVersao').value;
    const files = [...e.target.files];
    if (!files.length) return;
    let count = 0;
    for (const f of files) {
      try {
        const dataUrl = await readFileAsDataUrl(f);
        await api.uploadTemplate(f.name, versao, dataUrl);
        count++;
      } catch (err) {
        showToast(`Falha em ${f.name}: ${err.message}`, true);
      }
    }
    e.target.value = '';
    await refreshWorkspace(false);
    showToast(`${count} template(s) salvo(s) em input/templates/${versao}/.`);
  });

  $('inputUploadFontes').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    let count = 0;
    for (const f of files) {
      try {
        const dataUrl = await readFileAsDataUrl(f);
        await api.uploadFonte(f.name, dataUrl);
        count++;
      } catch (err) {
        showToast(`Falha em ${f.name}: ${err.message}`, true);
      }
    }
    e.target.value = '';
    await refreshWorkspace(false);
    showToast(`${count} fonte(s) salva(s) em input/fontes/.`);
  });
}

// ---------------------------------------------------------
// Inicializacao
// ---------------------------------------------------------
function init() {
  bindTabs();
  bindWorkspaceControls();
  bindCardEditor();
  bindLayoutInspector();
  bindPresets();
  bindExports();
  bindBatch();

  bindCanvasInteractions(canvas, {
    onChange: (syncInspector) => {
      if (syncInspector) syncLayoutInspector();
      syncArtControls();
      redraw();
    },
    onSelectField: (field) => {
      state.selectedField = field;
      syncLayoutInspector();
      redraw();
    },
  });

  syncArtControls();
  syncLayoutInspector();
  updateArtStatusUi();

  refreshWorkspace(true);

  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('800 40px Grenze'),
      document.fonts.load('700 40px Grenze'),
      document.fonts.load('600 40px Alegreya'),
      document.fonts.load('italic 400 40px Alegreya'),
    ]).then(() => redraw(), () => {});
  }
}

init();
