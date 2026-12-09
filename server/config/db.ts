import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.ts';

let memoryServer: MongoMemoryServer | null = null;
let isConnected = false;

export async function connectDatabase(): Promise<void> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.mongoUri;

  if (!uri) {
    if (env.isProduction) {
      throw new Error(
        'MONGODB_URI environment variable is required in production. Configure your MongoDB Atlas connection string.'
      );
    }

    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'nammafix_dev',
      },
    });
    uri = memoryServer.getUri();
    console.log('[DB] Started development MongoDB instance via mongodb-memory-server');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  isConnected = false;
}

export function getDatabaseStatus(): 'connected' | 'disconnected' {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
