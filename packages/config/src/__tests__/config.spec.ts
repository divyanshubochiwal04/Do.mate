import { describe, it, expect } from 'vitest';
import { loadAndValidateEnv } from '../index';

describe('Config Package Tests', () => {
  const validMockEnv = {
    NODE_ENV: 'test',
    PORT: '4000',
    DATABASE_URL: 'postgresql://domate:domate_secret@localhost:5432/domate_db',
    JWT_ACCESS_SECRET: 'test_super_secret_access_token_32chars_long',
    JWT_REFRESH_SECRET: 'test_super_secret_refresh_token_32chars_long',
  };

  it('validates and loads valid configuration', () => {
    const config = loadAndValidateEnv(validMockEnv);
    expect(config.PORT).toBe(4000);
    expect(config.NODE_ENV).toBe('test');
    expect(config.DATABASE_URL).toContain('postgresql://');
  });

  it('fails fast when critical variables are missing', () => {
    expect(() => loadAndValidateEnv({})).toThrowError(/Invalid environment configuration/);
  });

  it('fails fast when JWT secret is too short', () => {
    expect(() =>
      loadAndValidateEnv({
        ...validMockEnv,
        JWT_ACCESS_SECRET: 'short_secret',
      })
    ).toThrowError(/at least 32 characters/);
  });
});
