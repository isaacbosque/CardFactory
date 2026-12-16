export const TIPOS = {
  criatura: 'Criatura',
  magia: 'Feitiço',
  estrutura: 'Estrutura',
  artefato: 'Artefato',
  territorio: 'Território',
  extra: 'Extra',
};

export const TIERS = {
  comum: 'Comum',
  incomum: 'Incomum',
  raro: 'Raro',
  epico: 'Épico',
  lendario: 'Lendário',
};

export const FACS = {
  verdelume: 'Círculo de Verdelume',
  ferruneo: 'Conclave Ferrúneo',
  neutro: 'Neutra',
};

export const VERSOES = {
  normal: 'Normal',
  fullart: 'Full Art',
};

export const ACENTO = {
  verdelume: '#86b56c',
  ferruneo: '#c9743f',
  neutro: '#a9a48f',
};

export const CAMPOS = {
  arte: 'Área da Arte',
  custo: 'Custo (Mana)',
  nome: 'Nome da Carta',
  linha: 'Tipo / Subtipo',
  raridade: 'Selo de Raridade',
  texto: 'Texto de Regra',
  flavor: 'Flavor / Lore',
  ataque: 'Ataque',
  defesa: 'Vida / Defesa',
  codigo: 'Rodapé / Código',
};

export const TEXT_FIELDS = ['custo', 'nome', 'linha', 'raridade', 'texto', 'flavor', 'ataque', 'defesa', 'codigo'];

export const FONTES_BASE = [
  'Grenze',
  'Alegreya',
  'Georgia',
  'Palatino Linotype',
  'Times New Roman',
  'serif',
  'sans-serif',
];

export const DEFAULT_LAYOUTS = {
  normal: {
  "arte": {
    "visible": true,
    "x": 9,
    "y": 11.5,
    "w": 82,
    "h": 46,
    "radius": 0
  },
  "custo": {
    "visible": true,
    "x": 6.5,
    "y": 5.2,
    "w": 13,
    "h": 8.2,
    "font": "Grenze",
    "maxSize": 7.2,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1f1710",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "nome": {
    "visible": true,
    "x": 22,
    "y": 6.2,
    "w": 58,
    "h": 5.8,
    "font": "Grenze",
    "maxSize": 4.6,
    "weight": "700",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1f1710",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "linha": {
    "visible": true,
    "x": 14,
    "y": 58.2,
    "w": 72,
    "h": 4.2,
    "font": "Grenze",
    "maxSize": 3.6,
    "weight": "700",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1f1710",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "raridade": {
    "visible": true,
    "x": 34,
    "y": 63.8,
    "w": 32,
    "h": 3.2,
    "font": "Grenze",
    "maxSize": 2.8,
    "weight": "700",
    "italic": false,
    "uppercase": true,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f4e6c8",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "texto": {
    "visible": true,
    "x": 14.5,
    "y": 68.5,
    "w": 71,
    "h": 11.5,
    "font": "Alegreya",
    "maxSize": 3.4,
    "weight": "600",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1b140d",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "flavor": {
    "visible": true,
    "x": 15.5,
    "y": 80.5,
    "w": 69,
    "h": 8.8,
    "font": "Alegreya",
    "maxSize": 2.8,
    "weight": "400",
    "italic": true,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#2e241b",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "ataque": {
    "visible": true,
    "x": 6.5,
    "y": 85.2,
    "w": 13.5,
    "h": 8.5,
    "font": "Grenze",
    "maxSize": 6.8,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f8f1df",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "defesa": {
    "visible": true,
    "x": 80,
    "y": 85.2,
    "w": 13.5,
    "h": 8.5,
    "font": "Grenze",
    "maxSize": 6.8,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f8f1df",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "codigo": {
    "visible": true,
    "x": 18,
    "y": 95.8,
    "w": 64,
    "h": 3.0,
    "font": "Alegreya",
    "maxSize": 2.0,
    "weight": "600",
    "italic": false,
    "uppercase": true,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1f1710",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  }
},
  fullart: {
  "arte": {
    "visible": true,
    "x": 9.5,
    "y": 6.2,
    "w": 81,
    "h": 86,
    "radius": 2.0
  },
  "custo": {
    "visible": true,
    "x": 7.2,
    "y": 6.2,
    "w": 12.5,
    "h": 8.0,
    "font": "Grenze",
    "maxSize": 7.2,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#ffffff",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "nome": {
    "visible": true,
    "x": 22,
    "y": 7.2,
    "w": 62,
    "h": 5.5,
    "font": "Grenze",
    "maxSize": 4.8,
    "weight": "700",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f5f0e1",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "linha": {
    "visible": true,
    "x": 12.5,
    "y": 65.2,
    "w": 55,
    "h": 4.0,
    "font": "Grenze",
    "maxSize": 3.6,
    "weight": "700",
    "italic": false,
    "uppercase": false,
    "align": "left",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f5f0e1",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "raridade": {
    "visible": true,
    "x": 72,
    "y": 65.5,
    "w": 16,
    "h": 3.4,
    "font": "Grenze",
    "maxSize": 2.4,
    "weight": "700",
    "italic": false,
    "uppercase": true,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f5f0e1",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "texto": {
    "visible": true,
    "x": 14,
    "y": 70.5,
    "w": 72,
    "h": 10.0,
    "font": "Alegreya",
    "maxSize": 3.4,
    "weight": "600",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#f5f0e1",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "flavor": {
    "visible": true,
    "x": 18,
    "y": 81.5,
    "w": 64,
    "h": 8.5,
    "font": "Alegreya",
    "maxSize": 2.7,
    "weight": "400",
    "italic": true,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#e6decb",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "ataque": {
    "visible": true,
    "x": 6.8,
    "y": 85.8,
    "w": 13.5,
    "h": 8.2,
    "font": "Grenze",
    "maxSize": 6.8,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#ffffff",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "defesa": {
    "visible": true,
    "x": 79.5,
    "y": 85.8,
    "w": 13.5,
    "h": 8.2,
    "font": "Grenze",
    "maxSize": 6.8,
    "weight": "800",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#ffffff",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  },
  "codigo": {
    "visible": true,
    "x": 18,
    "y": 95.5,
    "w": 64,
    "h": 3.0,
    "font": "Alegreya",
    "maxSize": 2.0,
    "weight": "600",
    "italic": false,
    "uppercase": false,
    "align": "center",
    "valign": "middle",
    "lineHeight": 1.18,
    "letterSpacing": 0,
    "color": "#1a1a1a",
    "opacity": 1,
    "strokeEnabled": false,
    "strokeColor": "#000000",
    "strokeWidth": 0,
    "shadowEnabled": false,
    "shadowColor": "#000000",
    "shadowBlur": 0,
    "shadowOffsetX": 0,
    "shadowOffsetY": 0
  }
},
};

export function cloneLayout(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function criarLayoutPadrao(versao = 'normal') {
  return cloneLayout(DEFAULT_LAYOUTS[versao === 'fullart' ? 'fullart' : 'normal']);
}

export function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function detectTipo(s) {
  const v = norm(s);
  if (/criatura|creature/.test(v)) return 'criatura';
  if (/feitico|magia|spell/.test(v)) return 'magia';
  if (/estrutura|structure/.test(v)) return 'estrutura';
  if (/artefato|artifact/.test(v)) return 'artefato';
  if (/territorio|territory|terreno/.test(v)) return 'territorio';
  if (/extra/.test(v)) return 'extra';
  return null;
}

export function detectTier(s) {
  const v = norm(s);
  if (/incomum|uncommon/.test(v)) return 'incomum';
  if (/comum|common/.test(v)) return 'comum';
  if (/epic/.test(v)) return 'epico';
  if (/lendari|legendary/.test(v)) return 'lendario';
  if (/rar[oae]/.test(v)) return 'raro';
  return null;
}

export function detectFac(s) {
  const v = norm(s);
  if (/verdelume/.test(v)) return 'verdelume';
  if (/ferrun|ferrugem/.test(v)) return 'ferruneo';
  if (/neutr/.test(v)) return 'neutro';
  return null;
}

export function detectVersao(s) {
  const v = norm(s);
  if (/full[_\-\s]?art|(^|[_\-\s/])fa([_\-\s/.]|$)/.test(v)) return 'fullart';
  return 'normal';
}
