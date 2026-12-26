import { MongoClient, type Db } from 'mongodb';
import { env } from './env.js';

const username = encodeURIComponent(env.DB_USER);
const password = encodeURIComponent(env.DB_PASSWORD);
const mongoUri = `mongodb+srv://${username}:${password}@cluster0.d2ts7wd.mongodb.net/?retryWrites=true&w=majority`;

interface MongoState {
  client: MongoClient | null;
  db: Db | null;
}

const globalForMongo = globalThis as typeof globalThis & {
  __bloodDonationMongoState?: MongoState;
};

const mongoState: MongoState =
  globalForMongo.__bloodDonationMongoState ?? { client: null, db: null };
globalForMongo.__bloodDonationMongoState = mongoState;

interface InspectableMongoClient extends MongoClient {
  topology?: { isDestroyed?: () => boolean };
  s?: { hasBeenClosed?: boolean };
}

function isClientClosed(client: MongoClient): boolean {
  const inspectable = client as InspectableMongoClient;
  return inspectable.s?.hasBeenClosed === true || inspectable.topology?.isDestroyed?.() === true;
}

function createClient(): MongoClient {
  const nextClient = new MongoClient(mongoUri);
  mongoState.client = nextClient;
  mongoState.db = nextClient.db(env.MONGODB_DB_NAME);
  return nextClient;
}

function getActiveClient(): MongoClient {
  const current = mongoState.client;
  if (!current || isClientClosed(current)) {
    return createClient();
  }

  return current;
}

function getActiveDb(): Db {
  getActiveClient();
  return mongoState.db as Db;
}

export const client: MongoClient = new Proxy({} as MongoClient, {
  get(_target, property) {
    const current = getActiveClient();
    const value = Reflect.get(current, property, current);
    return typeof value === 'function' ? value.bind(current) : value;
  },
});

export const db: Db = new Proxy({} as Db, {
  get(_target, property) {
    const current = getActiveDb();
    const value = Reflect.get(current, property, current);
    return typeof value === 'function' ? value.bind(current) : value;
  },
});

function describeMongoError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'UnknownError';
  }

  const mongoError = error as Error & { code?: string | number; codeName?: string };
  const code = mongoError.codeName ?? mongoError.code;

  return code !== undefined ? `${mongoError.name}: ${code}` : mongoError.name;
}

export async function connectToMongoDB() {
  const activeClient = getActiveClient();
  try {
    await activeClient.connect();
    console.log('You successfully connected to MongoDB!');
    return activeClient;
  } catch (error) {
    if (mongoState.client === activeClient) {
      mongoState.client = null;
      mongoState.db = null;
    }
    await activeClient.close().catch(() => undefined);
    throw new Error(`MongoDB connection failed (${describeMongoError(error)})`);
  }
}

export async function disconnectFromMongoDB() {
  const activeClient = mongoState.client;
  mongoState.client = null;
  mongoState.db = null;

  if (activeClient) {
    await activeClient.close();
  }
}
