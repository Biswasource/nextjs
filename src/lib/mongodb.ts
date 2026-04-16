import { MongoClient, ObjectId, type Collection } from "mongodb";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/next_task_auth";
const dbName = process.env.MONGODB_DB ?? "next_task_auth";

type MongoGlobal = typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
  _mongoIndexesPromise?: Promise<void>;
};

export type UserDocument = {
  _id: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

export type TaskDocument = {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
};

async function getClient() {
  const globalForMongo = globalThis as MongoGlobal;

  if (!globalForMongo._mongoClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo._mongoClientPromise = client.connect();
  }

  return globalForMongo._mongoClientPromise;
}

export async function getDb() {
  const client = await getClient();
  return client.db(dbName);
}

export async function getCollections(): Promise<{
  users: Collection<UserDocument>;
  tasks: Collection<TaskDocument>;
}> {
  const db = await getDb();
  const users = db.collection<UserDocument>("users");
  const tasks = db.collection<TaskDocument>("tasks");
  const globalForMongo = globalThis as MongoGlobal;

  if (!globalForMongo._mongoIndexesPromise) {
    globalForMongo._mongoIndexesPromise = Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      tasks.createIndex({ userId: 1, createdAt: -1 }),
    ]).then(() => undefined);
  }

  await globalForMongo._mongoIndexesPromise;

  return { users, tasks };
}
