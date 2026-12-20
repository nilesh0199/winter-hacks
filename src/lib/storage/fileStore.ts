import fs from "fs/promises";
import path from "path";
import type { Exchange, UserAccount } from "../types";
import type { StorageAdapter } from "./adapter";
import { DynamoStorageAdapter } from "./dynamoStore";

interface StoreShape {
  exchanges: Record<string, Exchange>;
  users?: Record<string, UserAccount>;
}

const DATA_DIR = path.resolve(process.cwd(), process.env.DATA_DIR || ".data");
const STORE_PATH = path.join(DATA_DIR, "exchanges.json");

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(): Promise<StoreShape> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreShape;
    if (parsed && typeof parsed.exchanges === "object") {
      if (!parsed.users) parsed.users = {};
      return parsed;
    }
  } catch {
    // Initialize fresh store
  }
  const initial: StoreShape = { exchanges: {}, users: {} };
  await atomicWrite(initial);
  return initial;
}

async function atomicWrite(data: StoreShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmpPath, STORE_PATH);
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeChain.then(fn, fn);
  writeChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

class FileStorageAdapter implements StorageAdapter {
  async getExchangeByOrganizerCode(code: string): Promise<Exchange | null> {
    const store = await ensureStoreFile();
    const match = Object.values(store.exchanges).find(
      (ex) => ex.organizerCode === code
    );
    return match ? structuredClone(match) : null;
  }

  async getExchangeByJoinCode(joinCode: string): Promise<Exchange | null> {
    const normalized = joinCode.trim().toUpperCase();
    if (!normalized) return null;
    const store = await ensureStoreFile();
    const match = Object.values(store.exchanges).find(
      (ex) =>
        (ex.joinCode || ex.id.slice(-6).toUpperCase()).toUpperCase() ===
        normalized
    );
    return match ? structuredClone(match) : null;
  }

  async getExchangeByRevealToken(
    token: string
  ): Promise<{ exchange: Exchange; participantId: string } | null> {
    const store = await ensureStoreFile();
    for (const ex of Object.values(store.exchanges)) {
      const p = ex.participants.find((item) => item.revealToken === token);
      if (p) {
        return { exchange: structuredClone(ex), participantId: p.id };
      }
    }
    return null;
  }

  async listExchangesForUser(userId: string): Promise<{
    organized: Exchange[];
    participating: Array<{ exchange: Exchange; participantId: string }>;
  }> {
    const store = await ensureStoreFile();
    const organized: Exchange[] = [];
    const participating: Array<{ exchange: Exchange; participantId: string }> =
      [];

    for (const ex of Object.values(store.exchanges)) {
      if (ex.ownerUserId === userId) {
        organized.push(structuredClone(ex));
      }
      const p = ex.participants.find((item) => item.userId === userId);
      if (p) {
        participating.push({
          exchange: structuredClone(ex),
          participantId: p.id,
        });
      }
    }

    organized.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    participating.sort((a, b) =>
      b.exchange.createdAt.localeCompare(a.exchange.createdAt)
    );
    return { organized, participating };
  }

  async saveExchange(exchange: Exchange): Promise<void> {
    await enqueue(async () => {
      const store = await ensureStoreFile();
      store.exchanges[exchange.id] = structuredClone(exchange);
      await atomicWrite(store);
    });
  }

  async updateExchange(
    exchangeId: string,
    mutator: (current: Exchange) => Exchange
  ): Promise<Exchange | null> {
    return enqueue(async () => {
      const store = await ensureStoreFile();
      const existing = store.exchanges[exchangeId];
      if (!existing) return null;
      const updated = mutator(structuredClone(existing));
      store.exchanges[exchangeId] = updated;
      await atomicWrite(store);
      return structuredClone(updated);
    });
  }

  async getUserById(id: string): Promise<UserAccount | null> {
    const store = await ensureStoreFile();
    const user = store.users?.[id];
    return user ? structuredClone(user) : null;
  }

  async getUserByUsername(username: string): Promise<UserAccount | null> {
    const normalized = username.trim().toLowerCase();
    const store = await ensureStoreFile();
    const user = Object.values(store.users ?? {}).find(
      (u) => u.username === normalized
    );
    return user ? structuredClone(user) : null;
  }

  async getUserByCognitoSub(sub: string): Promise<UserAccount | null> {
    const store = await ensureStoreFile();
    const user = Object.values(store.users ?? {}).find(
      (u) => u.cognitoSub === sub
    );
    return user ? structuredClone(user) : null;
  }

  async saveUser(user: UserAccount): Promise<void> {
    await enqueue(async () => {
      const store = await ensureStoreFile();
      if (!store.users) store.users = {};
      store.users[user.id] = structuredClone(user);
      await atomicWrite(store);
    });
  }
}

const dynamoExchangesTable = process.env.DYNAMODB_EXCHANGES_TABLE?.trim();
const dynamoUsersTable = process.env.DYNAMODB_USERS_TABLE?.trim();

export const storage: StorageAdapter =
  dynamoExchangesTable && dynamoUsersTable
    ? new DynamoStorageAdapter({
        exchangesTable: dynamoExchangesTable,
        usersTable: dynamoUsersTable,
        region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION,
      })
    : new FileStorageAdapter();
