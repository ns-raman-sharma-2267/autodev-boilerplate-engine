import { afterAll, afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { apiClient } from '../src/services/apiClient.js';

describe('apiClient', () => {
  const originalFetch = globalThis.fetch;
  const originalBaseUrl = globalThis.__VITE_API_BASE_URL__;
  let fetchMock: any;

  beforeEach(() => {
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;
    globalThis.__VITE_API_BASE_URL__ = undefined;
  });

  afterEach(() => {
    jest.resetAllMocks();
    globalThis.__VITE_API_BASE_URL__ = originalBaseUrl;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it('uses default API base URL when env variable is unavailable', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      text: async () => '[]',
    });

    await apiClient.listBoilerplates();

    expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/boilerplates', {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  });

  it('uses configured API base URL from runtime global', async () => {
    globalThis.__VITE_API_BASE_URL__ = 'https://example.test/api';
    fetchMock.mockResolvedValue({
      ok: true,
      text: async () => '[]',
    });

    await apiClient.listBoilerplates();

    expect(globalThis.fetch).toHaveBeenCalledWith('https://example.test/api/boilerplates', {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  });

  it('throws a descriptive error when the request fails', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      text: async () => JSON.stringify({ message: 'Service unavailable' }),
    });

    await expect(apiClient.listBoilerplates()).rejects.toThrow('Request failed with status 503');
  });

  it('normalizes backend _id to frontend id', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify([
          {
            _id: 'mongo-id-1',
            name: 'MERN Starter',
            description: 'Structured MERN boilerplate with linting and test setup.',
            stack: ['MongoDB', 'Express', 'React', 'Node.js'],
            status: 'active',
            createdAt: '2026-04-23T00:00:00.000Z',
            updatedAt: '2026-04-23T00:00:00.000Z',
          },
        ]),
    });

    const result = await apiClient.listBoilerplates();

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('mongo-id-1');
  });

  it('creates a boilerplate using POST and normalizes the response', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          _id: 'mongo-id-2',
          name: 'SaaS Starter',
          description: 'Starter with auth and billing.',
          stack: ['MongoDB', 'Express', 'React', 'Node.js'],
          status: 'draft',
          createdAt: '2026-04-23T00:00:00.000Z',
          updatedAt: '2026-04-23T00:00:00.000Z',
        }),
    });

    const result = await apiClient.createBoilerplate({
      name: 'SaaS Starter',
      description: 'Starter with auth and billing.',
      stack: ['MongoDB', 'Express', 'React', 'Node.js'],
      status: 'draft',
    });

    expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/boilerplates', {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      body: JSON.stringify({
        name: 'SaaS Starter',
        description: 'Starter with auth and billing.',
        stack: ['MongoDB', 'Express', 'React', 'Node.js'],
        status: 'draft',
      }),
    });
    expect(result.id).toBe('mongo-id-2');
    expect(result.name).toBe('SaaS Starter');
  });
});
