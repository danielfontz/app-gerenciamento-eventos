import { ApiKeySession, PageInfo, PagedResult } from '../types';

export const BASE_URL = 'https://gerenciamento-eventos.onrender.com';
const API_VERSION = '2';

let currentApiKey: string | null = null;
let unauthorizedHandler: ((message: string) => void) | null = null;

export function setApiKey(key: string | null) {
  currentApiKey = key;
}

export function setUnauthorizedHandler(handler: ((message: string) => void) | null) {
  unauthorizedHandler = handler;
}

function extractList<T>(data: any): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (data._embedded && typeof data._embedded === 'object') {
    const firstArray = Object.values(data._embedded).find(Array.isArray);
    if (Array.isArray(firstArray)) return firstArray as T[];
  }
  if (Array.isArray(data.content)) return data.content;
  return [];
}

function extractPageInfo(data: any, fallbackCount: number): PageInfo {
  if (data?.page) {
    return {
      number: data.page.number ?? 0,
      size: data.page.size ?? fallbackCount,
      totalElements: data.page.totalElements ?? fallbackCount,
      totalPages: data.page.totalPages ?? 1,
    };
  }
  return {
    number: data?.number ?? 0,
    size: data?.size ?? fallbackCount,
    totalElements: data?.totalElements ?? fallbackCount,
    totalPages: data?.totalPages ?? 1,
  };
}

function parseErrorMessage(rawText: string, status: number): string {
  const fallback = `Erro ${status}`;
  if (!rawText) return fallback;

  try {
    const json = JSON.parse(rawText);
    if (typeof json === 'string') return json;
    if (json.detail) return String(json.detail);
    if (json.message) return String(json.message);

    if (json && typeof json === 'object') {
      const ignored = new Set(['timestamp', 'status', 'path', 'trace', 'error']);
      const entries = Object.entries(json)
        .filter(([k]) => !ignored.has(k))
        .map(([k, v]) => {
          const val = typeof v === 'object' ? JSON.stringify(v) : String(v);
          return Number.isNaN(Number(k)) ? `${k}: ${val}` : val;
        });
      if (entries.length > 0) return entries.join('; ');
    }
  } catch {
    if (rawText.length < 300) return rawText;
  }

  return fallback;
}

async function request<T>(
  endpoint: string,
  options: RequestInit & { apiKeyOverride?: string } = {}
): Promise<T> {
  const { apiKeyOverride, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/hal+json, application/json',
    'X-API-Version': API_VERSION,
    ...(customHeaders as Record<string, string> | undefined),
  };

  const keyToUse = apiKeyOverride ?? currentApiKey;
  if (keyToUse && !headers['X-API-Key']) {
    headers['X-API-Key'] = keyToUse;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      ...rest,
      headers,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique sua internet ou aguarde o servidor iniciar.');
  }

  if (!response.ok) {
    const raw = await response.text();
    const message = parseErrorMessage(raw, response.status);

    if (response.status === 401 && !endpoint.startsWith('/api-keys')) {
      unauthorizedHandler?.('Sua sessão expirou ou a chave foi revogada.');
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export const api = {
  validateApiKey: (chave: string): Promise<ApiKeySession> =>
    request<ApiKeySession>('/api-keys/validar', {
      method: 'GET',
      apiKeyOverride: chave.trim(),
    }),

  getPage: async <T>(endpoint: string): Promise<PagedResult<T>> => {
    const data = await request<any>(endpoint);
    const items = extractList<T>(data);
    return {
      items,
      page: extractPageInfo(data, items.length),
    };
  },

  getList: async <T>(endpoint: string): Promise<T[]> => {
    const data = await request<any>(endpoint);
    return extractList<T>(data);
  },

  post: <T>(endpoint: string, body: unknown): Promise<T> =>
    request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: <T>(endpoint: string, body: unknown): Promise<T> =>
    request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (endpoint: string): Promise<void> =>
    request<void>(endpoint, { method: 'DELETE' }),
};
