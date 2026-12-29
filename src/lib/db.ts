import mongoose from 'mongoose';

const globalForMongoose = globalThis as unknown as {
  __receiptMongooseCache?: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
    listenersRegistered?: boolean;
  };
};

if (!globalForMongoose.__receiptMongooseCache) {
  globalForMongoose.__receiptMongooseCache = {
    conn: null,
    promise: null,
    listenersRegistered: false,
  };
}

const cached = globalForMongoose.__receiptMongooseCache;

export function getMongoUri(): string | undefined {
  return process.env.MONGODB_URI || process.env.MONGO_URI || process.env.DATABASE_URL;
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB || 'store';
}

export async function connectToDatabase() {
  const MONGODB_URI = getMongoUri();
  const MONGODB_DB = getMongoDbName();

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (cached.conn) {
    if (cached.conn.connection.readyState === 1) {
      return cached.conn;
    }
    try {
      await cached.conn.disconnect();
    } catch {
      // ignore disconnect error on stale socket
    }
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      heartbeatFrequencyMS: 10000,
      family: 4,
      dbName: MONGODB_DB,
    });
  }

  try {
    cached.conn = await cached.promise;

    if (!cached.listenersRegistered) {
      mongoose.connection.on('error', () => {
        cached.conn = null;
        cached.promise = null;
      });
      mongoose.connection.on('disconnected', () => {
        cached.conn = null;
        cached.promise = null;
      });
      cached.listenersRegistered = true;
    }

    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw err;
  }
}
