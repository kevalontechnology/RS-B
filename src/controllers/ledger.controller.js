const asyncWrapper = require('../utils/asyncWrapper');
const { paginatedResponse } = require('../utils/responseHandler');
const Ledger = require('../models/Ledger');

const getLedgerEntries = asyncWrapper(async (req, res) => {
  const { customerId, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (customerId) filter.customerId = customerId;

  const skip = (Number(page) - 1) * Number(limit);
  const ledgerEntries = await Ledger.find(filter)
    .populate('customerId', 'shopName ownerName mobile')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await Ledger.countDocuments(filter);

  return paginatedResponse(res, 200, 'Ledger entries retrieved', ledgerEntries, page, limit, total);
});

module.exports = {
  getLedgerEntries
};
