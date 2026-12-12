import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Load .env first!
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/maxxstram';

console.log('🔍 Debug - MONGODB_URI from env:', MONGODB_URI.replace(/:([^:@]+)@/, ':****@'));

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env');
}

export async function connectDB(): Promise<typeof mongoose> {
  // Close any existing connections first
  if (mongoose.connection.readyState !== 0) {
    console.log('⚠️  Closing existing connection...');
    await mongoose.connection.close();
  }

  const opts = {
    bufferCommands: false,
  };

  console.log('🔌 Attempting to connect to MongoDB Atlas...');

  try {
    await mongoose.connect(MONGODB_URI, opts);
    console.log('✅ Connected to MongoDB');
    return mongoose;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    throw error;
  }
}

export default connectDB;
