import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeFallbackJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGODB_URI?.trim() || process.env.MONGO_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || runtimeFallbackJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN?.trim() || process.env.APP_URL?.trim() || 'http://localhost:3000',
  enableDevDemoSeed:
    process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_DEMO_SEED !== 'false',
  demoUserPassword: process.env.DEMO_USER_PASSWORD?.trim() || '',
};
