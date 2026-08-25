import { describe, it, expect, beforeEach, beforeAll, vi } from 'vitest';
import { AuthService } from '../auth.service';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as argon2 from 'argon2';

describe('Auth & Security Audit Tests', () => {
  let authService: AuthService;
  let mockPrisma: any;
  let mockJwtService: any;
  let mockMail: any;

  beforeAll(() => {
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_ACCESS_SECRET = 'super-secret-access-token-key-for-tests';
    process.env.JWT_REFRESH_SECRET = 'super-secret-refresh-token-key-for-tests';
  });

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      passwordResetOtp: {
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn(),
        update: vi.fn(),
      },
      session: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        create: vi.fn(),
      },
      $transaction: vi.fn().mockImplementation((actions) => Promise.all(actions)),
    };
    mockJwtService = {
      signAsync: vi.fn().mockResolvedValue('test.jwt.token'),
    };
    mockMail = {
      sendPasswordResetOtp: vi.fn().mockResolvedValue(true),
    };

    authService = new AuthService(mockPrisma, mockJwtService, mockMail);
  });

  it('rejects login when user is not found with generic error', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      authService.login({ email: 'nonexistent@example.com', password: 'password123' })
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects login when password does not match', async () => {
    const passwordHash = await argon2.hash('realpassword');
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      passwordHash,
      isActive: true,
      role: 'USER',
    });

    await expect(
      authService.login({ email: 'user@example.com', password: 'wrongpassword' })
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects OTP reset if OTP is invalid or expired in database', async () => {
    mockPrisma.passwordResetOtp.findMany.mockResolvedValue([]); // Expired or missing

    await expect(
      authService.resetPassword({
        email: 'user@example.com',
        otp: '999999',
        newPassword: 'newSecurePassword123',
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('invalidates OTP immediately upon successful password reset', async () => {
    const otpHash = await argon2.hash('123456');
    mockPrisma.passwordResetOtp.findMany.mockResolvedValue([
      {
        id: 'otp-rec-1',
        email: 'user@example.com',
        otpHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        isUsed: false,
      },
    ]);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      isActive: true,
    });
    mockPrisma.user.update.mockResolvedValue({});
    mockPrisma.passwordResetOtp.update.mockResolvedValue({});

    await authService.resetPassword({
      email: 'user@example.com',
      otp: '123456',
      newPassword: 'newSecurePassword123',
    });

    expect(mockPrisma.passwordResetOtp.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'otp-rec-1' },
        data: expect.objectContaining({ isUsed: true }),
      })
    );
  });
});
