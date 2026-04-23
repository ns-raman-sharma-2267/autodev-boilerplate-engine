import { model, Schema } from 'mongoose';

const boilerplateSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    stack: {
      type: [String],
      required: true,
      validate: [(value: string[]) => value.length > 0, 'Stack is required'],
    },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'active', 'archived'],
      default: 'draft',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const BoilerplateModel = model('Boilerplate', boilerplateSchema);
