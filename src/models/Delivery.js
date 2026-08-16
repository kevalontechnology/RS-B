const mongoose = require('mongoose');
const { DELIVERY_STATUS } = require('../constants/statuses');

const deliverySchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order ID is required'],
      unique: true,
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
      index: true
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    address: {
      type: String,
      required: true
    },
    location: {
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 }
    },
    status: {
      type: String,
      enum: Object.values(DELIVERY_STATUS),
      default: DELIVERY_STATUS.PENDING,
      index: true
    },
    startedAt: {
      type: Date
    },
    deliveredAt: {
      type: Date
    },
    deliveryNotes: {
      type: String,
      default: ''
    },
    customerConfirmation: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Delivery', deliverySchema);
