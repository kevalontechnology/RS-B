const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { generateTokens } = require('../../src/services/auth.service');
const env = require('../../src/config/env');
const { ALLOWED_ORDER_LIFECYCLE, ORDER_STATUS } = require('../../src/constants/statuses');

describe('Unit Test: Auth & Security Functions', () => {
  it('should generate valid JWT access and refresh tokens', () => {
    const mockUser = {
      _id: '60c72b2f9b1e8a0015f9b1e1',
      email: 'test@example.com',
      role: 'ADMIN'
    };

    const tokens = generateTokens(mockUser);
    expect(tokens).toHaveProperty('accessToken');
    expect(tokens).toHaveProperty('refreshToken');

    const decodedAccess = jwt.verify(tokens.accessToken, env.JWT_ACCESS_SECRET);
    expect(decodedAccess.id).toBe(mockUser._id);
    expect(decodedAccess.role).toBe('ADMIN');
  });

  it('should hash password and correctly verify password matches', async () => {
    const plainPassword = 'SecretPassword123!';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);

    const matchSuccess = await bcrypt.compare(plainPassword, hashedPassword);
    const matchFailure = await bcrypt.compare('WrongPassword', hashedPassword);

    expect(matchSuccess).toBe(true);
    expect(matchFailure).toBe(false);
  });

  it('should validate allowed status lifecycle transitions correctly', () => {
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.PLACED]).toContain(ORDER_STATUS.CONFIRMED);
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.CONFIRMED]).toContain(ORDER_STATUS.PROCESSING);
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.PROCESSING]).toContain(ORDER_STATUS.READY_FOR_DELIVERY);
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.READY_FOR_DELIVERY]).toContain(ORDER_STATUS.OUT_FOR_DELIVERY);
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.OUT_FOR_DELIVERY]).toContain(ORDER_STATUS.DELIVERED);
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.DELIVERED]).toContain(ORDER_STATUS.COMPLETED);

    // Invalid transition check
    expect(ALLOWED_ORDER_LIFECYCLE[ORDER_STATUS.DELIVERED]).not.toContain(ORDER_STATUS.PROCESSING);
  });
});
