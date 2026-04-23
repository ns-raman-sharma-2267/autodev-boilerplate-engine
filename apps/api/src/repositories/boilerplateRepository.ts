import type { UpdateQuery } from 'mongoose';

import { BoilerplateModel } from '../models/BoilerplateModel.js';

const SORT_NEWEST_FIRST = { createdAt: -1 } as const;
const UPDATE_OPTIONS = {
  new: true,
  runValidators: true,
} as const;

export interface BoilerplateDocument {
  _id: string;
  name: string;
  description: string;
  stack: string[];
  status: 'draft' | 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export class BoilerplateRepository {
  async create(input: Pick<BoilerplateDocument, 'name' | 'description' | 'stack' | 'status'>) {
    return BoilerplateModel.create(input);
  }

  async findAll() {
    return BoilerplateModel.find().sort(SORT_NEWEST_FIRST).lean<BoilerplateDocument[]>();
  }

  async findById(id: string) {
    return BoilerplateModel.findById(id).lean<BoilerplateDocument | null>();
  }

  async updateById(id: string, input: UpdateQuery<BoilerplateDocument>) {
    return BoilerplateModel.findByIdAndUpdate(
      id,
      input,
      UPDATE_OPTIONS,
    ).lean<BoilerplateDocument | null>();
  }

  async deleteById(id: string) {
    return BoilerplateModel.findByIdAndDelete(id).lean<BoilerplateDocument | null>();
  }
}
