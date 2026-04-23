import type { Boilerplate } from '../types/boilerplate.js';

declare global {
  var __VITE_API_BASE_URL__: string | undefined;
}

function getBaseUrl(): string {
  return (globalThis.__VITE_API_BASE_URL__ ?? 'http://localhost:4000/api').replace(/\/$/, '');
}

type ApiBoilerplate = Omit<Boilerplate, 'id'> & {
  _id: string;
};

export interface BoilerplateCreateInput {
  name: string;
  description: string;
  stack: string[];
  status: Boilerplate['status'];
}

function joinUrl(path: string): string {
  return `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

function normalizeBoilerplate(item: ApiBoilerplate): Boilerplate {
  return {
    id: item._id,
    name: item.name,
    description: item.description,
    stack: item.stack,
    status: item.status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

type FetchRequestInit = Parameters<typeof globalThis.fetch>[1];
type FetchResponse = Awaited<ReturnType<typeof globalThis.fetch>>;

async function parseJsonSafely<T>(response: FetchResponse): Promise<T> {
  const text = await response.text();

  if (!text) {
    return null as T;
  }

  return JSON.parse(text) as T;
}

async function request<T>(path: string, init?: FetchRequestInit): Promise<T> {
  const response = await globalThis.fetch(joinUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return parseJsonSafely<T>(response);
}

export const apiClient = {
  listBoilerplates: async () => {
    const boilerplates = await request<ApiBoilerplate[]>('/boilerplates');

    return boilerplates.map(normalizeBoilerplate);
  },
  createBoilerplate: async (payload: BoilerplateCreateInput) => {
    const created = await request<ApiBoilerplate>('/boilerplates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return normalizeBoilerplate(created);
  },
  downloadBoilerplate: async (id: string) => {
    const response = await globalThis.fetch(joinUrl(`/boilerplates/${id}/download`), {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }

    const blob = await response.blob();
    const url = globalThis.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      response.headers.get('content-disposition')?.split('filename=')[1]?.replaceAll('"', '') ??
      'boilerplate.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    globalThis.URL.revokeObjectURL(url);
  },
};
