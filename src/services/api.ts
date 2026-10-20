import { Platform } from 'react-native';

// URL pública da sua API no Render (sem barra no final)
export const BASE_URL = 'https://gerenciamento-eventos.onrender.com';

/**
 * Extrai arrays tanto de respostas padrão quanto de CollectionModel do Spring HATEOAS (_embedded)
 */
function extractList<T>(data: any): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (data._embedded) {
    const firstKey = Object.keys(data._embedded)[0];
    return firstKey ? data._embedded[firstKey] : [];
  }
  return [];
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Erro HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const api = {
  getList: async <T>(endpoint: string): Promise<T[]> => {
    const data = await request<any>(endpoint);
    return extractList<T>(data);
  },
  post: <T>(endpoint: string, body: any): Promise<T> =>
    request<T>(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(endpoint: string, body: any): Promise<T> =>
    request<T>(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (endpoint: string): Promise<void> =>
    request<void>(endpoint, { method: 'DELETE' }),
};