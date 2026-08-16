const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: [
        'ORDER_CREATED',
        'ORDER_CONFIRMED',
        'ORDER_PROCESSING',
        'READY_FOR_DELIVERY',
        'ORDER_READY_FOR_DELIVERY',
        'OUT_FOR_DELIVERY',
        'ORDER_DELIVERED',
        'ORDER_CANCELLED',
        'PAYMENT_RECEIVED',
        'PAYMENT_REMINDER',
        'NEW_CUSTOMER',
        'LOW_STOCK',
        'SYSTEM'
      ],
      default: 'SYSTEM',
      index: true
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Notification', notificationSchema);
