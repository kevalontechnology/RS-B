const mongoose = require('mongoose');
const { STOCK_TRANSACTION_TYPE } = require('../constants/statuses');

const stockTransactionSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
      index: true
    },
    type: {
      type: String,
      enum: Object.values(STOCK_TRANSACTION_TYPE),
      required: true,
      index: true
    },
    quantity: {
      type: Number,
      required: true
    },
    referenceType: {
      type: String,
      enum: ['ORDER', 'MANUAL_ADJUSTMENT', 'INITIAL_STOCK', 'STOCK_IN'],
      default: 'ORDER'
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true
    },
    previousStock: {
      type: Number,
      required: true
    },
    newStock: {
      type: Number,
      required: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);
