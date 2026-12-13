import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Load .env first!
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/maxxstram';

console.log('🔍 Debug - MONGODB_URI from env:', MONGODB_URI.replace(/:([^:@]+)@/, ':****@'));

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env');
}

// Track connection state
let isConnecting = false;
let connectionPromise: Promise<typeof mongoose> | null = null;

export async function connectDB(): Promise<typeof mongoose> {
  // If already connected, return immediately
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // If currently connecting, wait for that connection to complete
  if (isConnecting && connectionPromise) {
    return connectionPromise;
  }

  // Start new connection
  isConnecting = true;

  const opts = {
    bufferCommands: false,
    maxPoolSize: 10,
    minPoolSize: 2,
    socketTimeoutMS: 45000,
    serverSelectionTimeoutMS: 10000,
  };

  console.log('🔌 Connecting to MongoDB Atlas...');

  connectionPromise = mongoose.connect(MONGODB_URI, opts)
    .then(() => {
      console.log('✅ Connected to MongoDB');
      isConnecting = false;
      return mongoose;
    })
    .catch((error) => {
      console.error('❌ MongoDB connection error:', error);
      isConnecting = false;
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
}

// Handle connection events
mongoose.connection.on('connected', () => {
  console.log('🔗 MongoDB connection established');
});

mongoose.connection.on('error', (err) => {
  console.error('⚠️ MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('🔌 MongoDB disconnected');
  isConnecting = false;
  connectionPromise = null;
});

export default connectDB;
