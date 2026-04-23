import { Router } from 'express';

import { BoilerplateController } from '../controllers/boilerplateController.js';

export const boilerplateRouter = Router();

/**
 * GET /api/boilerplates
 * Returns all boilerplate records.
 */
boilerplateRouter.get('/', BoilerplateController.list);

/**
 * GET /api/boilerplates/:id
 * Returns a single boilerplate by id.
 */
boilerplateRouter.get('/:id', BoilerplateController.get);

/**
 * GET /api/boilerplates/:id/download
 * Downloads a generated zip package for the selected boilerplate.
 */
boilerplateRouter.get('/:id/download', BoilerplateController.download);

/**
 * POST /api/boilerplates
 * Creates a new boilerplate from request payload.
 */
boilerplateRouter.post('/', BoilerplateController.create);

/**
 * PATCH /api/boilerplates/:id
 * Applies a partial update to an existing boilerplate.
 */
boilerplateRouter.patch('/:id', BoilerplateController.update);

/**
 * DELETE /api/boilerplates/:id
 * Deletes an existing boilerplate.
 */
boilerplateRouter.delete('/:id', BoilerplateController.remove);
