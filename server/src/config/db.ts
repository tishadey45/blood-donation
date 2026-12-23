import { MongoClient } from 'mongodb';
import { env } from './env.js';

const username = encodeURIComponent(env.DB_USER);
const password = encodeURIComponent(env.DB_PASSWORD);

export const client = new MongoClient(
  `mongodb+srv://${username}:${password}@cluster0.d2ts7wd.mongodb.net/?retryWrites=true&w=majority`,
);

function describeMongoError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'UnknownError';
  }

  const mongoError = error as Error & { code?: string | number; codeName?: string };
  const code = mongoError.codeName ?? mongoError.code;

  return code !== undefined ? `${mongoError.name}: ${code}` : mongoError.name;
}

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log('You successfully connected to MongoDB!');
    return client;
  } catch (error) {
    throw new Error(`MongoDB connection failed (${describeMongoError(error)})`);
  }
}

export const db = client.db(env.MONGODB_DB_NAME);

export async function disconnectFromMongoDB() {
  await client.close();
}
