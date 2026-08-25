import { UserRole } from './auth';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
  workingHoursStart?: string | null; // e.g. "09:00"
  workingHoursEnd?: string | null;   // e.g. "18:00"
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

export type UserPublicProfile = Pick<
  User,
  'id' | 'email' | 'name' | 'role' | 'avatarUrl' | 'timezone' | 'workingHoursStart' | 'workingHoursEnd'
>;
