const RAW_BASE = import.meta.env.DEV ? import.meta.env.VITE_API_BASE_URL || '' : '';
const API_BASE = RAW_BASE.replace(/\/+$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed with status ${response.status}.`);
    err.status = response.status;
    err.fields = data?.fields || null;
    throw err;
  }

  return data;
}

export const api = {
  getConfig: () => request('/api/config'),
  getHealth: () => request('/health'),
  estimate: (workload) =>
    request('/api/estimate', {
      method: 'POST',
      body: JSON.stringify(workload),
    }),
  listScenarios: () => request('/api/scenarios'),
  getScenario: (id) => request(`/api/scenarios/${encodeURIComponent(id)}`),
  saveScenario: (workload) =>
    request('/api/scenarios', {
      method: 'POST',
      body: JSON.stringify(workload),
    }),
  deleteScenario: (id) =>
    request(`/api/scenarios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  compareScenarios: (idA, idB) =>
    request(
      `/api/scenarios/compare?a=${encodeURIComponent(idA)}&b=${encodeURIComponent(idB)}`
    ),
  parseDescription: (description) =>
    request('/api/ai-parse', {
      method: 'POST',
      body: JSON.stringify({ description }),
    }),
};
