import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { loadAndValidateEnv, APP_CONSTANTS } from '@domate/config';
import { generateRandomNumericOtp } from '@domate/utils';
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  VerifyOtpDto,
  ResetPasswordDto,
} from '@domate/contracts';
import { UserRole, AuthTokens, UserPublicProfile } from '@domate/types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly env = loadAndValidateEnv();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService
  ) {}

  async register(dto: RegisterDto): Promise<{ user: UserPublicProfile; tokens: AuthTokens }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        role: UserRole.USER,
      },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role as UserRole);
    await this.saveSession(user.id, tokens.refreshToken);
    this.logger.log(`User registered: ${user.email}`);

    return {
      user: this.toPublicProfile(user),
      tokens,
    };
  }

  async login(dto: LoginDto): Promise<{ user: UserPublicProfile; tokens: AuthTokens }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role as UserRole);
    await this.saveSession(user.id, tokens.refreshToken);
    this.logger.log(`User logged in: ${user.email}`);

    return {
      user: this.toPublicProfile(user),
      tokens,
    };
  }

  async refreshTokens(dto: RefreshTokenDto): Promise<AuthTokens> {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.env.JWT_REFRESH_SECRET,
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('User not found or inactive');
      }

      // Cryptographic session verification
      const sessions = await this.prisma.session.findMany({
        where: { userId: user.id, expiresAt: { gt: new Date() } },
      });

      let matchedSessionId: string | null = null;
      for (const session of sessions) {
        const isMatch = await argon2.verify(session.refreshTokenHash, dto.refreshToken);
        if (isMatch) {
          matchedSessionId = session.id;
          break;
        }
      }

      if (!matchedSessionId) {
        throw new UnauthorizedException('Invalid or revoked refresh token');
      }

      // Delete consumed session and rotate tokens
      await this.prisma.session.delete({ where: { id: matchedSessionId } });
      const newTokens = await this.generateTokens(user.id, user.email, user.role as UserRole);
      await this.saveSession(user.id, newTokens.refreshToken);

      return newTokens;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { userId },
    });
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      // Do not reveal email existence
      return { message: 'If the email exists, a password reset code has been sent.' };
    }

    const otp = generateRandomNumericOtp(APP_CONSTANTS.OTP_LENGTH);
    const otpHash = await argon2.hash(otp);
    const expiresAt = new Date(Date.now() + APP_CONSTANTS.OTP_EXPIRATION_MINUTES * 60000);

    // Invalidate prior active OTPs
    await this.prisma.passwordResetOtp.updateMany({
      where: { email: user.email, isUsed: false },
      data: { isUsed: true },
    });

    await this.prisma.passwordResetOtp.create({
      data: {
        email: user.email,
        otpHash,
        expiresAt,
      },
    });

    await this.mailService.sendPasswordResetOtp(user.email, otp);
    return { message: 'If the email exists, a password reset code has been sent.' };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ valid: boolean }> {
    const validOtp = await this.findValidOtpRecord(dto.email, dto.otp);
    return { valid: !!validOtp };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const otpRecord = await this.findValidOtpRecord(dto.email, dto.otp);
    if (!otpRecord) {
      throw new BadRequestException('Invalid or expired OTP code');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const passwordHash = await argon2.hash(dto.newPassword);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.passwordResetOtp.update({
        where: { id: otpRecord.id },
        data: { isUsed: true },
      }),
      this.prisma.session.deleteMany({
        where: { userId: user.id },
      }),
    ]);

    return { message: 'Password has been reset successfully. Please log in.' };
  }

  private async findValidOtpRecord(email: string, otp: string) {
    const records = await this.prisma.passwordResetOtp.findMany({
      where: {
        email: email.toLowerCase(),
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });

    if (records.length === 0 || !records[0]) return null;
    const record = records[0];

    if (record.attempts >= APP_CONSTANTS.MAX_OTP_ATTEMPTS) {
      await this.prisma.passwordResetOtp.update({
        where: { id: record.id },
        data: { isUsed: true },
      });
      return null;
    }

    const isValid = await argon2.verify(record.otpHash, otp);
    if (!isValid) {
      await this.prisma.passwordResetOtp.update({
        where: { id: record.id },
        data: { attempts: record.attempts + 1 },
      });
      return null;
    }

    return record;
  }

  private async generateTokens(userId: string, email: string, role: UserRole): Promise<AuthTokens> {
    const payload = { sub: userId, email, role, jti: randomUUID() };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.env.JWT_ACCESS_SECRET,
      expiresIn: this.env.JWT_ACCESS_EXPIRATION as any,
    });

    const refreshToken = this.jwtService.sign(
      { sub: userId, email, role, jti: randomUUID() },
      {
        secret: this.env.JWT_REFRESH_SECRET,
        expiresIn: this.env.JWT_REFRESH_EXPIRATION as any,
      }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 minutes in seconds
    };
  }

  private async saveSession(userId: string, refreshToken: string) {
    const refreshTokenHash = await argon2.hash(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash,
        expiresAt,
      },
    });
  }

  private toPublicProfile(user: any): UserPublicProfile {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      workingHoursStart: user.workingHoursStart,
      workingHoursEnd: user.workingHoursEnd,
    };
  }
}
