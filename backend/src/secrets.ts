/**
 * AWS Secrets Manager loader
 * Called once at startup; caches values in memory.
 * Falls back to env vars for local dev (NODE_ENV !== 'production').
 *
 * Production: npm install @aws-sdk/client-secrets-manager
 * The dynamic import means the SDK is only required when actually running in prod.
 */

interface Secrets {
  DB_PASSWORD: string;
  JWT_SECRET: string;
  ANTHROPIC_API_KEY: string;
}

let cached: Secrets | null = null;

export async function loadSecrets(): Promise<void> {
  // Local dev: use .env vars directly
  if (process.env.NODE_ENV !== 'production') {
    cached = {
      DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
      JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-minimum-32-characters!!',
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
    };
    return;
  }

  // Production: pull from AWS Secrets Manager
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
  const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'us-east-1' });
  const secretName = process.env.SECRET_NAME || 'clinical-scribe/production';
  const resp = await client.send(new GetSecretValueCommand({ SecretId: secretName }));

  if (resp.SecretString) {
    const parsed = JSON.parse(resp.SecretString) as Secrets;
    cached = parsed;
    process.env.DB_PASSWORD = cached.DB_PASSWORD;
    process.env.JWT_SECRET = cached.JWT_SECRET;
    process.env.ANTHROPIC_API_KEY = cached.ANTHROPIC_API_KEY;
    console.log('Secrets loaded from AWS Secrets Manager');
  }
}

export function getSecret(key: keyof Secrets): string {
  if (!cached) throw new Error('loadSecrets() must be called before getSecret()');
  return cached[key];
}
