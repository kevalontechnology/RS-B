const mongoose = require('mongoose');
const { VISIT_STATUS } = require('../constants/statuses');

const visitSchema = new mongoose.Schema(
  {
    salesmanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Salesman',
      required: [true, 'Salesman is required'],
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
      index: true
    },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      index: true
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date
    },
    startLocation: {
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 }
    },
    endLocation: {
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 }
    },
    status: {
      type: String,
      enum: Object.values(VISIT_STATUS),
      default: VISIT_STATUS.STARTED,
      index: true
    },
    notes: {
      type: String,
      default: ''
    },
    orderCreated: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    paymentCollected: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Visit', visitSchema);
