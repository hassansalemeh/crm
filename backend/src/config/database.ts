import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  try {
    const databaseUrl = process.env.DATABASE;

    if (!databaseUrl) {
      throw new Error('DATABASE environment variable is missing');
    }

    await mongoose.connect(databaseUrl);

    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};