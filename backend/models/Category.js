import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    nameMr: { type: String, default: '', trim: true },
    nameHi: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    icon: { type: String, default: 'Briefcase' },
    defaultMinWage: { type: Number, default: 400 },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

const Category = mongoose.model('Category', categorySchema);
export default Category;
