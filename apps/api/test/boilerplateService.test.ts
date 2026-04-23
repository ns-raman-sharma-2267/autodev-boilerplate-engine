import { describe, expect, it, jest } from '@jest/globals';

import { AppError } from '../src/errors/AppError.js';
import type { BoilerplateRepository } from '../src/repositories/boilerplateRepository.js';
import { BoilerplateService } from '../src/services/boilerplateService.js';

import { boilerplateDocument, boilerplatePayload } from './utils/boilerplateFixtures.js';

type BoilerplateRepositoryMock = {
  [K in keyof BoilerplateRepository]: jest.MockedFunction<BoilerplateRepository[K]>;
};

function createRepositoryMock(): BoilerplateRepositoryMock {
  return {
    create: jest.fn<BoilerplateRepository['create']>(),
    findAll: jest.fn<BoilerplateRepository['findAll']>(),
    findById: jest.fn<BoilerplateRepository['findById']>(),
    updateById: jest.fn<BoilerplateRepository['updateById']>(),
    deleteById: jest.fn<BoilerplateRepository['deleteById']>(),
  };
}

describe('BoilerplateService', () => {
  it('creates a boilerplate through the repository', async () => {
    const repository = createRepositoryMock();
    repository.create.mockResolvedValue(
      boilerplateDocument as unknown as Awaited<ReturnType<BoilerplateRepository['create']>>,
    );
    const service = new BoilerplateService(repository);

    const created = await service.createBoilerplate(boilerplatePayload);

    expect(repository.create).toHaveBeenCalledWith(boilerplatePayload);
    expect(created).toEqual(boilerplateDocument);
  });

  it('lists boilerplates through the repository', async () => {
    const repository = createRepositoryMock();
    repository.findAll.mockResolvedValue([boilerplateDocument]);
    const service = new BoilerplateService(repository);

    const items = await service.listBoilerplates();

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(items).toEqual([boilerplateDocument]);
  });

  it('returns a boilerplate by id', async () => {
    const repository = createRepositoryMock();
    repository.findById.mockResolvedValue(boilerplateDocument);
    const service = new BoilerplateService(repository);

    const item = await service.getBoilerplate(boilerplateDocument._id);

    expect(repository.findById).toHaveBeenCalledWith(boilerplateDocument._id);
    expect(item).toEqual(boilerplateDocument);
  });

  it('throws AppError when boilerplate id does not exist', async () => {
    const repository = createRepositoryMock();
    repository.findById.mockResolvedValue(null);
    const service = new BoilerplateService(repository);

    await expect(service.getBoilerplate('missing-id')).rejects.toThrow(AppError);
    await expect(service.getBoilerplate('missing-id')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Boilerplate not found',
    });
  });

  it('updates boilerplate through repository', async () => {
    const repository = createRepositoryMock();
    const updatedDocument = { ...boilerplateDocument, status: 'archived' as const };
    repository.updateById.mockResolvedValue(updatedDocument);
    const service = new BoilerplateService(repository);

    const result = await service.updateBoilerplate(boilerplateDocument._id, {
      status: 'archived',
    });

    expect(repository.updateById).toHaveBeenCalledWith(boilerplateDocument._id, {
      status: 'archived',
    });
    expect(result).toEqual(updatedDocument);
  });

  it('throws AppError when update target does not exist', async () => {
    const repository = createRepositoryMock();
    repository.updateById.mockResolvedValue(null);
    const service = new BoilerplateService(repository);

    await expect(
      service.updateBoilerplate('missing-id', { status: 'draft' }),
    ).rejects.toMatchObject({
      statusCode: 404,
      message: 'Boilerplate not found',
    });
  });

  it('deletes boilerplate through repository', async () => {
    const repository = createRepositoryMock();
    repository.deleteById.mockResolvedValue(boilerplateDocument);
    const service = new BoilerplateService(repository);

    const deleted = await service.deleteBoilerplate(boilerplateDocument._id);

    expect(repository.deleteById).toHaveBeenCalledWith(boilerplateDocument._id);
    expect(deleted).toEqual(boilerplateDocument);
  });

  it('throws AppError when delete target does not exist', async () => {
    const repository = createRepositoryMock();
    repository.deleteById.mockResolvedValue(null);
    const service = new BoilerplateService(repository);

    await expect(service.deleteBoilerplate('missing-id')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Boilerplate not found',
    });
  });
});
