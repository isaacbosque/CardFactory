async function reqJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

export function scanWorkspace() {
  return reqJson('/api/scan');
}

export function loadDataFile(file) {
  return reqJson(`/api/data?file=${encodeURIComponent(file)}`);
}

export function saveDataFile(filename, content) {
  return reqJson('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content }),
  });
}

export function uploadArte(filename, dataUrl) {
  return reqJson('/api/upload/arte', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, dataUrl }),
  });
}

export function uploadTemplate(filename, versao, dataUrl) {
  return reqJson('/api/upload/template', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, versao, dataUrl }),
  });
}

export function uploadFonte(filename, dataUrl) {
  return reqJson('/api/upload/fonte', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, dataUrl }),
  });
}

export function savePreset(preset) {
  return reqJson('/api/presets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preset),
  });
}

export function deletePreset(id) {
  return reqJson(`/api/presets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function exportCardToDisk(filename, versao, dataUrl) {
  return reqJson('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, versao, dataUrl }),
  });
}
