import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  amount: Number,
  currency: { type: String, default: 'usd' },
  paymentId: String, // From NOWPayments
  paymentStatus: { type: String, default: 'pending' }, // pending, finished, failed
  paymentUrl: String,
  createdAt: { type: Date, default: Date.now },
});

export const Order = mongoose.model('Order', OrderSchema);