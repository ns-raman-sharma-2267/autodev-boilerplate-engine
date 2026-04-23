export type BoilerplateStatus = 'draft' | 'active' | 'archived';

export interface Boilerplate {
  id: string;
  name: string;
  description: string;
  stack: string[];
  status: BoilerplateStatus;
  createdAt: string;
  updatedAt: string;
}
