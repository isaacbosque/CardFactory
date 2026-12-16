import { criarLayoutPadrao, cloneLayout, detectTipo, detectTier, detectFac } from './config.js';

const STORAGE_LAYOUTS_KEY = 'forja_v2_layouts';
const STORAGE_TPL_META_KEY = 'forja_v2_tpl_meta';

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

export const state = {
  // Lote e carta atual
  dataFiles: [],
  currentDataFile: '',
  batch: {
    format: 'batch',
    meta: null,
    cards: [],
    originals: [],
  },
  selectedIndex: -1,
  filters: {
    search: '',
    fac: '',
    tier: '',
    tipo: '',
  },

  // Versao e selecoes da carta atual
  versao: 'normal', // 'normal' | 'fullart'
  selectedField: 'arte',
  showGuides: true,
  trimExport: true,

  // Arte limpa atual
  artesDisk: [],
  currentArte: null, // { name, url, img, dataUrl?, fromDisk }
  artTransform: {
    normal: { zoom: 1, panX: 0, panY: 0 },
    fullart: { zoom: 1, panX: 0, panY: 0 },
  },

  // Templates
  templates: [], // { id, name, relPath, url, img, versao, tipo, tier, fac }
  tplMetaOverrides: readStorage(STORAGE_TPL_META_KEY, {}),
  manualTemplate: {
    normal: '',
    fullart: '',
  },

  // Fontes
  customFonts: [], // { name, family, url }

  // Layouts (salvos por versao: normal | fullart)
  layouts: readStorage(STORAGE_LAYOUTS_KEY, {}),

  // Presets (carregados de presets/*.json)
  presets: [],
  selectedPresetId: '',

  // Status / mensagens
  outputCount: { normal: 0, fullart: 0 },
  overflowFields: [],
  toast: null,
};

export function getCurrentCard() {
  if (state.selectedIndex < 0 || state.selectedIndex >= state.batch.cards.length) {
    return null;
  }
  return state.batch.cards[state.selectedIndex];
}

export function getLayout(versao = state.versao) {
  const key = versao === 'fullart' ? 'fullart' : 'normal';
  if (!state.layouts[key]) {
    state.layouts[key] = criarLayoutPadrao(key);
  } else {
    // garante todos os campos padrao caso exista layout parcial
    const padrao = criarLayoutPadrao(key);
    for (const [field, def] of Object.entries(padrao)) {
      if (!state.layouts[key][field]) {
        state.layouts[key][field] = cloneLayout(def);
      } else {
        state.layouts[key][field] = { ...def, ...state.layouts[key][field] };
      }
    }
  }
  return state.layouts[key];
}

export function saveLayoutsLocal() {
  writeStorage(STORAGE_LAYOUTS_KEY, state.layouts);
}

export function resetCurrentLayout() {
  const key = state.versao === 'fullart' ? 'fullart' : 'normal';
  state.layouts[key] = criarLayoutPadrao(key);
  saveLayoutsLocal();
}

export function saveTemplateMeta(relPath, meta) {
  state.tplMetaOverrides[relPath] = meta;
  writeStorage(STORAGE_TPL_META_KEY, state.tplMetaOverrides);
}

export function inferTemplateMeta(diskTpl) {
  const saved = state.tplMetaOverrides[diskTpl.relPath];
  if (saved) {
    return {
      versao: saved.versao || diskTpl.versaoPasta,
      tipo: saved.tipo ?? (detectTipo(diskTpl.name) || ''),
      tier: saved.tier ?? (detectTier(diskTpl.name) || ''),
      fac: saved.fac ?? (detectFac(diskTpl.name) || ''),
    };
  }
  return {
    versao: diskTpl.versaoPasta,
    tipo: detectTipo(diskTpl.name) || '',
    tier: detectTier(diskTpl.name) || '',
    fac: detectFac(diskTpl.name) || '',
  };
}

export function resolveTemplate(versao = state.versao, card = getCurrentCard()) {
  const manualId = state.manualTemplate[versao];
  if (manualId) {
    return state.templates.find((t) => t.id === manualId) || null;
  }

  const candidates = state.templates.filter((t) => t.versao === versao);
  if (!candidates.length) return null;

  const tipo = card ? card.tipo : 'criatura';
  const tier = card ? card.tier : 'comum';
  const fac = card ? card.fac : 'verdelume';

  // Pontuacao: match exato vale mais; coringa ('') tambem casa com menor prioridade
  let best = null;
  let bestScore = -1;

  for (const t of candidates) {
    if (t.tipo && t.tipo !== tipo) continue;
    if (t.tier && t.tier !== tier) continue;
    if (t.fac && t.fac !== fac) continue;

    let score = 0;
    if (t.tipo === tipo) score += 4;
    if (t.tier === tier) score += 4;
    if (t.fac === fac) score += 4;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }

  return best;
}

export function getArtTransform(versao = state.versao) {
  return state.artTransform[versao === 'fullart' ? 'fullart' : 'normal'];
}
