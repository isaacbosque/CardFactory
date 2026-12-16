import { TIPOS, TIERS, FACS, norm, detectTipo, detectTier, detectFac } from './config.js';

function cleanVal(v) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.join('\n');
  if (typeof v === 'object') return '';
  return String(v);
}

export function normalizeCard(raw, idx = 0) {
  const src = raw && typeof raw === 'object' ? (raw.carta || raw.card || raw) : {};
  const map = {};
  for (const [k, v] of Object.entries(src)) {
    map[norm(k).replace(/[^a-z0-9]/g, '')] = v;
  }

  const pick = (...keys) => {
    for (const k of keys) {
      if (map[k] !== undefined && map[k] !== null) return map[k];
    }
    return '';
  };

  const id = cleanVal(pick('idinterno', 'id', 'codigo', 'code')) || `CARTA-${String(idx + 1).padStart(3, '0')}`;
  const nome = cleanVal(pick('nome', 'name', 'titulo'));
  const custo = cleanVal(pick('customana', 'custo', 'cost', 'mana'));
  const ataque = cleanVal(pick('ataque', 'atk', 'attack', 'poder'));
  const defesa = cleanVal(pick('vidaintegridade', 'defesa', 'def', 'defense', 'vida', 'resistencia', 'integridade'));

  const tipoRaw = cleanVal(pick('tipo', 'type', 'tipodecarta'));
  const subtipo = cleanVal(pick('subtipo', 'subtype'));
  const tierRaw = cleanVal(pick('raridade', 'tier', 'rarity'));
  const facRaw = cleanVal(pick('faccao', 'faction'));

  const tipo = detectTipo(tipoRaw) || 'criatura';
  const tier = detectTier(tierRaw) || 'comum';
  const fac = detectFac(facRaw) || 'neutro';

  const texto = cleanVal(pick('textoregra', 'texto', 'efeito', 'textoefeito', 'textodeefeito', 'effect', 'regra', 'text'));

  let flavor = cleanVal(pick('flavor', 'flavortext', 'textoflavor', 'textosabor'));
  if (!flavor && src.lore_e_relacoes && typeof src.lore_e_relacoes === 'object') {
    flavor = cleanVal(src.lore_e_relacoes.gancho_lore || src.lore_e_relacoes.flavor || '');
  }
  if (flavor && !/^["“]/.test(flavor.trim())) {
    flavor = `“${flavor.trim()}”`;
  }

  const tipoLabel = tipoRaw || TIPOS[tipo];
  const tierLabel = tierRaw || TIERS[tier];
  const facLabel = facRaw || FACS[fac];

  const linha = subtipo ? `${tipoLabel} — ${subtipo}` : tipoLabel;
  const raridade = tierLabel.toUpperCase();
  const codigo = [id, tierLabel.toUpperCase(), facLabel.toUpperCase()].filter(Boolean).join(' • ');

  return {
    _index: idx,
    _edited: false,
    _raw: src,
    id,
    nome,
    custo,
    ataque,
    defesa,
    tipo,
    tier,
    fac,
    subtipo,
    linha,
    raridade,
    texto,
    flavor,
    codigo,
  };
}

export function parseCardsJson(jsonText) {
  const parsed = JSON.parse(String(jsonText || '').replace(/^\uFEFF/, ''));

  let format = 'single';
  let meta = null;
  let list = [];

  if (Array.isArray(parsed)) {
    format = 'array';
    list = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.cartas)) {
    format = 'batch';
    meta = parsed;
    list = parsed.cartas;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.cards)) {
    format = 'batch_cards';
    meta = parsed;
    list = parsed.cards;
  } else if (parsed && typeof parsed === 'object') {
    format = 'single';
    list = [parsed];
  } else {
    throw new Error('Estrutura JSON nao reconhecida. Esperado objeto de carta, array ou { "cartas": [...] }.');
  }

  const cards = list.map((item, idx) => normalizeCard(item, idx));
  const originals = cards.map((c) => JSON.parse(JSON.stringify(c)));

  return { format, meta, cards, originals };
}

export function buildExportJson(batchState) {
  const syncCard = (card) => {
    const out = JSON.parse(JSON.stringify(card._raw || {}));
    if ('id_interno' in out || !('id' in out)) out.id_interno = card.id;
    else out.id = card.id;

    out.nome = card.nome;
    out.faccao = FACS[card.fac] || out.faccao || card.fac;
    out.raridade = TIERS[card.tier] || out.raridade || card.tier;
    out.tipo = TIPOS[card.tipo] || out.tipo || card.tipo;

    if (card.subtipo) out.subtipo = card.subtipo;

    const numOrNull = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      const n = Number(val);
      return Number.isNaN(n) ? val : n;
    };

    if ('custo_mana' in out || !('custo' in out)) out.custo_mana = numOrNull(card.custo);
    else out.custo = numOrNull(card.custo);

    out.ataque = numOrNull(card.ataque);

    if ('vida_integridade' in out || !('defesa' in out)) out.vida_integridade = numOrNull(card.defesa);
    else out.defesa = numOrNull(card.defesa);

    if ('texto_regra' in out || !('texto' in out)) out.texto_regra = card.texto;
    else out.texto = card.texto;

    const cleanFlavor = String(card.flavor || '').replace(/^[“"]|[”"]$/g, '');
    if (out.lore_e_relacoes && typeof out.lore_e_relacoes === 'object') {
      out.lore_e_relacoes.gancho_lore = cleanFlavor;
    } else {
      out.flavor = cleanFlavor;
    }

    return out;
  };

  const synced = batchState.cards.map(syncCard);

  if (batchState.format === 'batch' && batchState.meta) {
    return { ...batchState.meta, cartas: synced };
  }
  if (batchState.format === 'batch_cards' && batchState.meta) {
    return { ...batchState.meta, cards: synced };
  }
  if (batchState.format === 'array') {
    return synced;
  }
  return synced[0] || {};
}
