import { AppError } from '../errors/AppError.js';
import { BoilerplateRepository } from '../repositories/boilerplateRepository.js';

export interface BoilerplatePayload {
  name: string;
  description: string;
  stack: string[];
  status: 'draft' | 'active' | 'archived';
}

export type BoilerplateUpdatePayload = Partial<BoilerplatePayload>;

export class BoilerplateService {
  constructor(private readonly repository: BoilerplateRepository) {}

  private requireBoilerplate<T>(value: T | null): T {
    if (!value) {
      throw new AppError(404, 'Boilerplate not found');
    }

    return value;
  }

  async createBoilerplate(payload: BoilerplatePayload) {
    return this.repository.create(payload);
  }

  async listBoilerplates() {
    return this.repository.findAll();
  }

  async getBoilerplate(id: string) {
    return this.requireBoilerplate(await this.repository.findById(id));
  }

  async updateBoilerplate(id: string, payload: BoilerplateUpdatePayload) {
    return this.requireBoilerplate(await this.repository.updateById(id, payload));
  }

  async deleteBoilerplate(id: string) {
    return this.requireBoilerplate(await this.repository.deleteById(id));
  }
}
