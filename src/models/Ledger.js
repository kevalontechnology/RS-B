const mongoose = require('mongoose');
const { LEDGER_TYPE } = require('../constants/statuses');

const ledgerSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
      index: true
    },
    type: {
      type: String,
      enum: Object.values(LEDGER_TYPE),
      required: [true, 'Ledger transaction type is required'],
      index: true
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true
    },
    debit: {
      type: Number,
      default: 0,
      min: 0
    },
    credit: {
      type: Number,
      default: 0,
      min: 0
    },
    balance: {
      type: Number,
      required: true
    },
    description: {
      type: String,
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

module.exports = mongoose.model('Ledger', ledgerSchema);
