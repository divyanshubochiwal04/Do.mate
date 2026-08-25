import { envSchema, type EnvConfig } from './env.schema.js';

export function loadAndValidateEnv(processEnv: Record<string, unknown> = process.env): EnvConfig {
  const result = envSchema.safeParse(processEnv);

  if (!result.success) {
    const formattedErrors = result.error.errors
      .map((err) => `  - ${err.path.join('.')}: ${err.message}`)
      .join('\n');
    throw new Error(`[Config Error] Invalid environment configuration:\n${formattedErrors}`);
  }

  return result.data;
}
