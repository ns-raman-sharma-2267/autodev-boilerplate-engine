import type { Request, Response } from 'express';

import { AppError } from '../errors/AppError.js';
import { BoilerplateRepository } from '../repositories/boilerplateRepository.js';
import { createBoilerplateSchema, updateBoilerplateSchema } from '../schemas/boilerplateSchemas.js';
import {
  BoilerplateService,
  type BoilerplateUpdatePayload,
} from '../services/boilerplateService.js';
import { createBoilerplateZip } from '../utils/zipGenerator.js';

const service = new BoilerplateService(new BoilerplateRepository());

function getBoilerplateId(id: string | string[] | undefined): string {
  const normalizedId = Array.isArray(id) ? id[0] : id;

  if (!normalizedId) {
    throw new AppError(400, 'Boilerplate id is required');
  }

  return normalizedId;
}

export class BoilerplateController {
  /**
   * Creates a new boilerplate record from a validated payload.
   */
  static async create(request: Request, response: Response): Promise<void> {
    const payload = createBoilerplateSchema.parse(request.body);
    const boilerplate = await service.createBoilerplate(payload);

    response.status(201).json(boilerplate);
  }

  /**
   * Returns boilerplates sorted by newest first.
   */
  static async list(_request: Request, response: Response): Promise<void> {
    const boilerplates = await service.listBoilerplates();

    response.json(boilerplates);
  }

  /**
   * Returns a single boilerplate by id.
   */
  static async get(request: Request, response: Response): Promise<void> {
    const boilerplate = await service.getBoilerplate(getBoilerplateId(request.params.id));

    response.json(boilerplate);
  }

  /**
   * Partially updates a boilerplate by id.
   */
  static async update(request: Request, response: Response): Promise<void> {
    const payload = updateBoilerplateSchema.parse(request.body) as BoilerplateUpdatePayload;
    const boilerplate = await service.updateBoilerplate(
      getBoilerplateId(request.params.id),
      payload,
    );

    response.json(boilerplate);
  }

  /**
   * Deletes a boilerplate by id.
   */
  static async remove(request: Request, response: Response): Promise<void> {
    await service.deleteBoilerplate(getBoilerplateId(request.params.id));

    response.status(204).send();
  }

  /**
   * Streams a generated starter zip for a selected boilerplate.
   */
  static async download(request: Request, response: Response): Promise<void> {
    const boilerplate = await service.getBoilerplate(getBoilerplateId(request.params.id));

    const filename = boilerplate.name.toLowerCase().replace(/\s+/g, '-');
    response.setHeader('Content-Type', 'application/zip');
    response.setHeader('Content-Disposition', `attachment; filename="${filename}.zip"`);

    try {
      const zipStream = await createBoilerplateZip({
        name: boilerplate.name,
        description: boilerplate.description,
        stack: boilerplate.stack,
      });

      zipStream.pipe(response);
    } catch (error) {
      if (!response.headersSent) {
        response.status(500).json({
          error: 'Failed to generate boilerplate download',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  }
}
