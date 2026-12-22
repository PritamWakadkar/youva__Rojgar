import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  mongoose.set('strictQuery', true);
  try {
    const options = { serverSelectionTimeoutMS: 8000 };
    try {
      const parsed = new URL(env.mongodbUri);
      if (!parsed.pathname || parsed.pathname === '/') {
        options.dbName = 'youva_rojgar';
      }
    } catch {
      // let mongoose handle non-standard URIs
    }
    const conn = await mongoose.connect(env.mongodbUri, options);
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error(`[MongoDB] Connection failed: ${err.message}`);
    throw err;
  }
};
