import type { BoilerplateDocument } from '../../src/repositories/boilerplateRepository.js';
import type { BoilerplatePayload } from '../../src/services/boilerplateService.js';

export const boilerplatePayload: BoilerplatePayload = {
  name: 'MERN Starter',
  description: 'Production-ready MERN starter with testing and linting setup.',
  stack: ['MongoDB', 'Express', 'React', 'Node.js'],
  status: 'active',
};

export const boilerplateDocument: BoilerplateDocument = {
  _id: '507f1f77bcf86cd799439011',
  name: boilerplatePayload.name,
  description: boilerplatePayload.description,
  stack: boilerplatePayload.stack,
  status: boilerplatePayload.status,
  createdAt: new Date('2026-04-23T00:00:00.000Z'),
  updatedAt: new Date('2026-04-23T00:00:00.000Z'),
};
