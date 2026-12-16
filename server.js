'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;

const DIRS = {
  public: path.join(ROOT, 'public'),
  data: path.join(ROOT, 'input', 'data'),
  artes: path.join(ROOT, 'input', 'artes'),
  templates: path.join(ROOT, 'input', 'templates'),
  templatesNormal: path.join(ROOT, 'input', 'templates', 'normal'),
  templatesFullart: path.join(ROOT, 'input', 'templates', 'fullart'),
  fontes: path.join(ROOT, 'input', 'fontes'),
  presets: path.join(ROOT, 'presets'),
  output: path.join(ROOT, 'output'),
  outputNormal: path.join(ROOT, 'output', 'normal'),
  outputFullart: path.join(ROOT, 'output', 'fullart'),
};

for (const dir of Object.values(DIRS)) {
  fs.mkdirSync(dir, { recursive: true });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const IMG_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const FONT_EXTS = new Set(['.ttf', '.otf', '.woff', '.woff2']);

function safeJoin(baseDir, relPath) {
  const clean = decodeURIComponent(String(relPath || '')).replace(/^[/\\]+/, '');
  const resolved = path.resolve(baseDir, clean);
  if (!resolved.startsWith(path.resolve(baseDir))) {
    return null;
  }
  return resolved;
}

function sanitizeFileName(name, fallbackExt = '') {
  const base = path.basename(String(name || 'arquivo')).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  if (!base) return 'arquivo' + fallbackExt;
  if (fallbackExt && !base.toLowerCase().endsWith(fallbackExt.toLowerCase())) {
    return base + fallbackExt;
  }
  return base;
}

function walkFiles(baseDir, extSet, prefix = '') {
  const out = [];
  if (!fs.existsSync(baseDir)) return out;
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(baseDir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extSet, rel));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!extSet || extSet.has(ext)) {
        out.push({ name: entry.name, relPath: rel, fullPath: full, ext });
      }
    }
  }
  return out;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function serveFile(res, filePath) {
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Arquivo nao encontrado');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

function readJsonBody(req, maxBytes = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Arquivo muito grande (limite 60MB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(new Error('JSON invalido no corpo da requisicao.'));
      }
    });
    req.on('error', reject);
  });
}

function decodeDataUrl(dataUrl) {
  const str = String(dataUrl || '');
  const idx = str.indexOf(',');
  if (idx === -1) throw new Error('Formato dataUrl invalido.');
  return Buffer.from(str.slice(idx + 1), 'base64');
}

function readPresets() {
  const files = walkFiles(DIRS.presets, new Set(['.json']));
  const list = [];
  for (const f of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(f.fullPath, 'utf-8'));
      const id = parsed.id || path.basename(f.name, '.json');
      list.push({
        id,
        name: parsed.name || id,
        builtin: Boolean(parsed.builtin),
        updatedAt: parsed.updatedAt || null,
        data: parsed.data || parsed,
      });
    } catch (_) {
      // ignora preset corrompido
    }
  }
  list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return list;
}

function scanWorkspace() {
  const dataFiles = walkFiles(DIRS.data, new Set(['.json'])).map((f) => ({
    name: f.name,
    relPath: f.relPath,
  }));

  const artes = walkFiles(DIRS.artes, IMG_EXTS).map((f) => ({
    name: f.name,
    relPath: f.relPath,
    url: '/files/artes/' + f.relPath.split('/').map(encodeURIComponent).join('/'),
  }));

  const templates = walkFiles(DIRS.templates, new Set(['.png'])).map((f) => {
    const lower = f.relPath.toLowerCase();
    const isFull = lower.startsWith('fullart/') || /full[_\-\s]?art|(^|[_\-\s])fa([_\-\s.]|$)/.test(lower);
    return {
      id: 'disk:' + f.relPath,
      name: f.name,
      relPath: f.relPath,
      versaoPasta: isFull ? 'fullart' : 'normal',
      url: '/files/templates/' + f.relPath.split('/').map(encodeURIComponent).join('/'),
    };
  });

  const fontes = walkFiles(DIRS.fontes, FONT_EXTS).map((f) => {
    const family = path.basename(f.name, f.ext).replace(/[_-]+/g, ' ').trim();
    return {
      name: f.name,
      family,
      relPath: f.relPath,
      url: '/files/fontes/' + f.relPath.split('/').map(encodeURIComponent).join('/'),
    };
  });

  const outNormal = walkFiles(DIRS.outputNormal, new Set(['.png'])).length;
  const outFullart = walkFiles(DIRS.outputFullart, new Set(['.png'])).length;

  return {
    dataFiles,
    artes,
    templates,
    fontes,
    presets: readPresets(),
    outputCount: { normal: outNormal, fullart: outFullart },
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // --- API ---
    if (pathname === '/api/scan' && req.method === 'GET') {
      return sendJson(res, 200, scanWorkspace());
    }

    if (pathname === '/api/data' && req.method === 'GET') {
      const rel = parsedUrl.searchParams.get('file');
      const full = safeJoin(DIRS.data, rel);
      if (!full || !fs.existsSync(full)) {
        return sendJson(res, 404, { error: 'Arquivo JSON nao encontrado em input/data/.' });
      }
      const text = fs.readFileSync(full, 'utf-8').replace(/^\uFEFF/, '');
      return sendJson(res, 200, { file: rel, text });
    }

    if (pathname === '/api/data' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const fname = sanitizeFileName(body.filename || 'cartas_editadas.json', '.json');
      const full = safeJoin(DIRS.data, fname);
      if (!full) return sendJson(res, 400, { error: 'Nome de arquivo invalido.' });
      const content = typeof body.content === 'string'
        ? body.content
        : JSON.stringify(body.content, null, 2);
      fs.writeFileSync(full, content, 'utf-8');
      return sendJson(res, 200, { ok: true, file: fname, savedPath: `input/data/${fname}` });
    }

    if (pathname === '/api/upload/arte' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const fname = sanitizeFileName(body.filename || 'arte.png');
      const ext = path.extname(fname).toLowerCase();
      if (!IMG_EXTS.has(ext)) {
        return sendJson(res, 400, { error: 'Formato de imagem nao suportado. Use PNG, JPG ou WebP.' });
      }
      const full = safeJoin(DIRS.artes, fname);
      if (!full) return sendJson(res, 400, { error: 'Caminho invalido.' });
      fs.writeFileSync(full, decodeDataUrl(body.dataUrl));
      return sendJson(res, 200, {
        ok: true,
        name: fname,
        relPath: fname,
        url: '/files/artes/' + encodeURIComponent(fname),
        savedPath: `input/artes/${fname}`,
      });
    }

    if (pathname === '/api/upload/template' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const versao = body.versao === 'fullart' ? 'fullart' : 'normal';
      const fname = sanitizeFileName(body.filename || 'template.png', '.png');
      const targetDir = versao === 'fullart' ? DIRS.templatesFullart : DIRS.templatesNormal;
      const full = safeJoin(targetDir, fname);
      if (!full) return sendJson(res, 400, { error: 'Caminho invalido.' });
      fs.writeFileSync(full, decodeDataUrl(body.dataUrl));
      return sendJson(res, 200, {
        ok: true,
        relPath: `${versao}/${fname}`,
        savedPath: `input/templates/${versao}/${fname}`,
      });
    }

    if (pathname === '/api/upload/fonte' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const fname = sanitizeFileName(body.filename || 'fonte.ttf');
      const ext = path.extname(fname).toLowerCase();
      if (!FONT_EXTS.has(ext)) {
        return sendJson(res, 400, { error: 'Use fontes .ttf, .otf, .woff ou .woff2.' });
      }
      const full = safeJoin(DIRS.fontes, fname);
      if (!full) return sendJson(res, 400, { error: 'Caminho invalido.' });
      fs.writeFileSync(full, decodeDataUrl(body.dataUrl));
      return sendJson(res, 200, {
        ok: true,
        name: fname,
        savedPath: `input/fontes/${fname}`,
      });
    }

    if (pathname === '/api/presets' && req.method === 'GET') {
      return sendJson(res, 200, { presets: readPresets() });
    }

    if (pathname === '/api/presets' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Informe um nome para o preset.' });
      const slug = (body.id || name)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'preset';
      const full = safeJoin(DIRS.presets, `${slug}.json`);
      if (!full) return sendJson(res, 400, { error: 'ID de preset invalido.' });
      const payload = {
        id: slug,
        name,
        builtin: Boolean(body.builtin),
        updatedAt: new Date().toISOString(),
        data: body.data,
      };
      fs.writeFileSync(full, JSON.stringify(payload, null, 2), 'utf-8');
      return sendJson(res, 200, { ok: true, preset: payload, savedPath: `presets/${slug}.json` });
    }

    if (pathname.startsWith('/api/presets/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/presets/'.length));
      const full = safeJoin(DIRS.presets, `${id}.json`);
      if (!full || !fs.existsSync(full)) {
        return sendJson(res, 404, { error: 'Preset nao encontrado.' });
      }
      fs.unlinkSync(full);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/export' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const versao = body.versao === 'fullart' ? 'fullart' : 'normal';
      const fname = sanitizeFileName(body.filename || 'carta.png', '.png');
      const targetDir = versao === 'fullart' ? DIRS.outputFullart : DIRS.outputNormal;
      const full = safeJoin(targetDir, fname);
      if (!full) return sendJson(res, 400, { error: 'Nome de saida invalido.' });
      fs.writeFileSync(full, decodeDataUrl(body.dataUrl));
      return sendJson(res, 200, {
        ok: true,
        savedPath: `output/${versao}/${fname}`,
      });
    }

    // --- ARQUIVOS DE INPUT / OUTPUT ---
    if (pathname.startsWith('/files/artes/')) {
      return serveFile(res, safeJoin(DIRS.artes, pathname.slice('/files/artes/'.length)));
    }
    if (pathname.startsWith('/files/templates/')) {
      return serveFile(res, safeJoin(DIRS.templates, pathname.slice('/files/templates/'.length)));
    }
    if (pathname.startsWith('/files/fontes/')) {
      return serveFile(res, safeJoin(DIRS.fontes, pathname.slice('/files/fontes/'.length)));
    }
    if (pathname.startsWith('/files/output/')) {
      return serveFile(res, safeJoin(DIRS.output, pathname.slice('/files/output/'.length)));
    }

    // --- FRONTEND ESTATICO (public/) ---
    const relPublic = pathname === '/' ? 'index.html' : pathname.slice(1);
    return serveFile(res, safeJoin(DIRS.public, relPublic));
  } catch (err) {
    console.error('[ERRO]', err);
    return sendJson(res, 500, { error: err.message || 'Erro interno no servidor.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log('===============================================');
  console.log(` Forja de Cartas rodando em http://${HOST}:${PORT}`);
  console.log('-----------------------------------------------');
  console.log(' Pastas de entrada:');
  console.log('   input/data/              -> arquivos .json de cartas/lotes');
  console.log('   input/artes/             -> artes limpas (.png/.jpg/.webp)');
  console.log('   input/templates/normal/  -> molduras PNG (Normal)');
  console.log('   input/templates/fullart/ -> molduras PNG (Full Art)');
  console.log('   input/fontes/            -> fontes (.ttf/.otf/.woff/.woff2)');
  console.log(' Pastas de saida:');
  console.log('   presets/                 -> presets salvos (.json)');
  console.log('   output/normal/           -> cartas PNG finais (Normal)');
  console.log('   output/fullart/          -> cartas PNG finais (Full Art)');
  console.log('===============================================');
});
