import { jest, expect, describe, it, beforeEach } from '@jest/globals';
import request from 'supertest';

import { boilerplateDocument, boilerplatePayload } from './utils/boilerplateFixtures.js';

const createMock = jest.fn<() => Promise<any>>();
const findMock = jest.fn<() => any>();
const findByIdMock = jest.fn<() => any>();
const findByIdAndUpdateMock = jest.fn<() => any>();
const findByIdAndDeleteMock = jest.fn<() => any>();

await jest.unstable_mockModule('../src/models/BoilerplateModel.js', () => ({
  BoilerplateModel: {
    create: createMock,
    find: findMock,
    findById: findByIdMock,
    findByIdAndUpdate: findByIdAndUpdateMock,
    findByIdAndDelete: findByIdAndDeleteMock,
  },
}));

const { createApp } = await import('../src/app.js');

function mockFindResult(value: any) {
  const leanMock = jest.fn<() => Promise<any>>().mockResolvedValue(value);
  const sortMock = jest.fn().mockReturnValue({ lean: leanMock });

  findMock.mockReturnValue({ sort: sortMock });

  return { sortMock, leanMock };
}

function mockLeanCall(mockFn: jest.Mock, value: any) {
  const leanMock = jest.fn<() => Promise<any>>().mockResolvedValue(value);

  mockFn.mockReturnValue({ lean: leanMock });

  return leanMock;
}

describe('boilerplate routes integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /api/boilerplates returns boilerplate list', async () => {
    const { sortMock } = mockFindResult([boilerplateDocument]);

    const response = await request(createApp()).get('/api/boilerplates');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]._id).toBe(boilerplateDocument._id);
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('GET /api/boilerplates/:id returns a single boilerplate', async () => {
    mockLeanCall(findByIdMock, boilerplateDocument);

    const response = await request(createApp()).get(`/api/boilerplates/${boilerplateDocument._id}`);

    expect(response.status).toBe(200);
    expect(response.body._id).toBe(boilerplateDocument._id);
    expect(findByIdMock).toHaveBeenCalledWith(boilerplateDocument._id);
  });

  it('GET /api/boilerplates/:id returns 404 for missing boilerplate', async () => {
    mockLeanCall(findByIdMock, null);

    const response = await request(createApp()).get('/api/boilerplates/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Boilerplate not found', details: null });
  });

  it('POST /api/boilerplates creates a boilerplate', async () => {
    createMock.mockResolvedValue(boilerplateDocument);

    const response = await request(createApp()).post('/api/boilerplates').send(boilerplatePayload);

    expect(response.status).toBe(201);
    expect(response.body._id).toBe(boilerplateDocument._id);
    expect(createMock).toHaveBeenCalledWith(boilerplatePayload);
  });

  it('POST /api/boilerplates returns 400 for invalid payload', async () => {
    const response = await request(createApp()).post('/api/boilerplates').send({
      name: 'AB',
      description: 'short',
      stack: [],
      status: 'invalid',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(Array.isArray(response.body.issues)).toBe(true);
  });

  it('PATCH /api/boilerplates/:id updates existing boilerplate', async () => {
    const updated = { ...boilerplateDocument, status: 'archived' };
    mockLeanCall(findByIdAndUpdateMock, updated);

    const response = await request(createApp())
      .patch(`/api/boilerplates/${boilerplateDocument._id}`)
      .send({ status: 'archived' });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('archived');
    expect(findByIdAndUpdateMock).toHaveBeenCalledWith(
      boilerplateDocument._id,
      { status: 'archived' },
      { new: true, runValidators: true },
    );
  });

  it('PATCH /api/boilerplates/:id returns 404 when target is missing', async () => {
    mockLeanCall(findByIdAndUpdateMock, null);

    const response = await request(createApp())
      .patch('/api/boilerplates/missing-id')
      .send({ status: 'draft' });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Boilerplate not found');
  });

  it('DELETE /api/boilerplates/:id removes existing boilerplate', async () => {
    mockLeanCall(findByIdAndDeleteMock, boilerplateDocument);

    const response = await request(createApp()).delete(
      `/api/boilerplates/${boilerplateDocument._id}`,
    );

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(findByIdAndDeleteMock).toHaveBeenCalledWith(boilerplateDocument._id);
  });

  it('DELETE /api/boilerplates/:id returns 404 when target is missing', async () => {
    mockLeanCall(findByIdAndDeleteMock, null);

    const response = await request(createApp()).delete('/api/boilerplates/missing-id');

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Boilerplate not found');
  });

  it('returns 404 for unknown routes', async () => {
    const response = await request(createApp()).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Route not found' });
  });

  it('returns 500 when an unexpected repository error happens', async () => {
    findMock.mockImplementation(() => {
      throw new Error('database crashed');
    });

    const response = await request(createApp()).get('/api/boilerplates');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: 'Internal server error' });
  });
});
