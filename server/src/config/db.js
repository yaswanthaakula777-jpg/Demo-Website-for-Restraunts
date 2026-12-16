import './env.js';
import mongoose from 'mongoose';

const globalCache = globalThis.__aurumMongooseCache || { conn: null, promise: null };
globalThis.__aurumMongooseCache = globalCache;

export async function connectDB() {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const uri =
    process.env.MONGODB_URI ||
    (isProd ? '' : 'mongodb://127.0.0.1:27017/aurum_bistro');

  if (!uri) {
    throw new Error(
      'MONGODB_URI environment variable is missing. Configure your MongoDB Atlas connection string.'
    );
  }

  if (!globalCache.promise) {
    mongoose.set('strictQuery', true);
    globalCache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then((mongooseInstance) => {
        console.log(
          `MongoDB connected: ${mongooseInstance.connection.host}/${mongooseInstance.connection.name}`
        );
        return mongooseInstance;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}
