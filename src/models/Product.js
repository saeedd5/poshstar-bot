import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  price: { type: Number, required: true }, // In USD or USDT
  image: String, // Optional URL
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
});

export const Product = mongoose.model('Product', ProductSchema);