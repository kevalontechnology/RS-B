const mongoose = require('mongoose');
const { CUSTOMER_STATUS } = require('../constants/statuses');

const customerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    shopName: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      index: true
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      index: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true
    },
    businessType: {
      type: String,
      default: 'RETAIL'
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true
    },
    address: {
      type: String,
      required: [true, 'Address is required']
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      index: true
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required']
    },
    location: {
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 }
    },
    assignedSalesman: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Salesman',
      index: true
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      index: true
    },
    creditLimit: {
      type: Number,
      default: 0,
      min: 0
    },
    outstandingAmount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: Object.values(CUSTOMER_STATUS),
      default: CUSTOMER_STATUS.ACTIVE,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

customerSchema.virtual('availableCredit').get(function () {
  return Math.max(0, (this.creditLimit || 0) - (this.outstandingAmount || 0));
});

module.exports = mongoose.model('Customer', customerSchema);
