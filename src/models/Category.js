import mongoose from 'mongoose';

const CategorySchema = new mongoose.Schema({
  title: { type: String, required: true },
  image: { type: String, required: true }, // URL of the image
});

export const Category = mongoose.model('Category', CategorySchema);