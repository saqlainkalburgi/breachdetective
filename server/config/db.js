import mongoose from 'mongoose';

let mongoConnected = false;
let lastMongoError = null;

export async function connectDatabase(uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/breachdetective') {
  if (!uri) {
    mongoConnected = false;
    lastMongoError = 'MONGODB_URI is not configured';
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    mongoConnected = true;
    lastMongoError = null;
    console.log(`[MongoDB] Connected to ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);
    return true;
  } catch (err) {
    mongoConnected = false;
    lastMongoError = err.message;
    console.warn(`[MongoDB] Could not connect (${err.message}). Running with in-memory fallback store.`);
    return false;
  }
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection?.readyState ?? 0;
  return {
    connected: mongoConnected && readyState === 1,
    engine: mongoConnected && readyState === 1 ? 'MongoDB (Mongoose)' : 'In-Memory Fallback',
    readyState,
    error: lastMongoError,
  };
}
