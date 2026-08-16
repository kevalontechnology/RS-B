const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true
    },
    code: {
      type: String,
      required: [true, 'Route code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    description: {
      type: String,
      default: ''
    },
    areas: [
      {
        type: String,
        trim: true
      }
    ],
    assignedSalesman: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Salesman',
      index: true
    },
    customerIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer'
      }
    ],
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
      index: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Route', routeSchema);
