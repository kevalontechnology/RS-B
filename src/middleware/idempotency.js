const ApiError = require('../utils/apiError');

const idempotencyCache = new Map();
// Cleanup old keys every 10 minutes (TTL 1 hour)
const idempotencyInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of idempotencyCache.entries()) {
    if (now - value.timestamp > 3600000) {
      idempotencyCache.delete(key);
    }
  }
}, 600000);
if (idempotencyInterval.unref) {
  idempotencyInterval.unref();
}

const checkIdempotency = (req, res, next) => {
  const idempotencyKey = req.headers['idempotency-key'];

  if (!idempotencyKey) {
    return next();
  }

  const cacheKey = `${req.user ? req.user.id : 'anon'}:${idempotencyKey}`;

  if (idempotencyCache.has(cacheKey)) {
    const cachedResponse = idempotencyCache.get(cacheKey);
    return res.status(cachedResponse.statusCode).json(cachedResponse.body);
  }

  // Intercept json method to store successful response
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      idempotencyCache.set(cacheKey, {
        statusCode: res.statusCode,
        body,
        timestamp: Date.now()
      });
    }
    return originalJson(body);
  };

  next();
};

module.exports = { checkIdempotency };
