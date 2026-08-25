import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserPublicProfile } from '@domate/types';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<UserPublicProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      workingHoursStart: user.workingHoursStart,
      workingHoursEnd: user.workingHoursEnd,
    };
  }

  async updateProfile(
    id: string,
    data: { name?: string; avatarUrl?: string; timezone?: string; workingHoursStart?: string; workingHoursEnd?: string }
  ): Promise<UserPublicProfile> {
    const user = await this.prisma.user.update({
      where: { id },
      data,
    });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      workingHoursStart: user.workingHoursStart,
      workingHoursEnd: user.workingHoursEnd,
    };
  }
}
