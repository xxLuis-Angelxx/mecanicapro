const API_BASE = import.meta.env.VITE_API_URL || '/api';
export const TOKEN_KEY = 'mecanicapro_access_token_v3';

export function getAccessToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // El cierre de sesión en memoria sigue funcionando aunque el almacenamiento esté bloqueado.
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAccessToken();
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Comprueba que la API esté ejecutándose.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({ message: 'El servidor devolvió una respuesta inválida.' }));
  if (!response.ok) throw new Error(data.message || `Error HTTP ${response.status}`);
  return data;
}
