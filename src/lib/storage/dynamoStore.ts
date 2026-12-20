import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Exchange, UserAccount } from "../types";
import type { StorageAdapter } from "./adapter";

/**
 * Amazon DynamoDB implementation of StorageAdapter.
 * Uses the two On-Demand tables created with String partition key `id`:
 * - `DYNAMODB_EXCHANGES_TABLE` (e.g. `ss_exchanges`)
 * - `DYNAMODB_USERS_TABLE` (e.g. `ss_users`)
 *
 * Automatically activated when both env vars are set; local dev and unit
 * tests continue to use `FileStorageAdapter` seamlessly.
 */
export class DynamoStorageAdapter implements StorageAdapter {
  private readonly doc: DynamoDBDocumentClient;
  private readonly exchangesTable: string;
  private readonly usersTable: string;
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(params: {
    exchangesTable: string;
    usersTable: string;
    region?: string;
  }) {
    this.exchangesTable = params.exchangesTable;
    this.usersTable = params.usersTable;
    const region =
      params.region ||
      process.env.AWS_REGION ||
      process.env.AWS_DEFAULT_REGION ||
      "ap-southeast-2";
    const client = new DynamoDBClient({ region });
    this.doc = DynamoDBDocumentClient.from(client, {
      marshallOptions: {
        removeUndefinedValues: true,
        convertEmptyValues: false,
      },
    });
  }

  private enqueue<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.queues.get(key) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    this.queues.set(
      key,
      next.then(
        () => undefined,
        () => undefined
      )
    );
    return next;
  }

  private async scanAll<T>(
    tableName: string,
    filter?: {
      FilterExpression: string;
      ExpressionAttributeNames?: Record<string, string>;
      ExpressionAttributeValues?: Record<string, unknown>;
    }
  ): Promise<T[]> {
    const items: T[] = [];
    let exclusiveStartKey: Record<string, unknown> | undefined;

    do {
      const res = await this.doc.send(
        new ScanCommand({
          TableName: tableName,
          ExclusiveStartKey: exclusiveStartKey,
          ...filter,
        })
      );
      if (Array.isArray(res.Items)) {
        items.push(...(res.Items as T[]));
      }
      exclusiveStartKey = res.LastEvaluatedKey as
        | Record<string, unknown>
        | undefined;
    } while (exclusiveStartKey);

    return items;
  }

  async getExchangeByOrganizerCode(code: string): Promise<Exchange | null> {
    const matches = await this.scanAll<Exchange>(this.exchangesTable, {
      FilterExpression: "#oc = :code",
      ExpressionAttributeNames: { "#oc": "organizerCode" },
      ExpressionAttributeValues: { ":code": code },
    });
    return matches[0] ? structuredClone(matches[0]) : null;
  }

  async getExchangeByJoinCode(joinCode: string): Promise<Exchange | null> {
    const normalized = joinCode.trim().toUpperCase();
    if (!normalized) return null;
    const all = await this.scanAll<Exchange>(this.exchangesTable);
    const match = all.find(
      (ex) =>
        (ex.joinCode || ex.id.slice(-6).toUpperCase()).toUpperCase() ===
        normalized
    );
    return match ? structuredClone(match) : null;
  }

  async getExchangeByRevealToken(
    token: string
  ): Promise<{ exchange: Exchange; participantId: string } | null> {
    const all = await this.scanAll<Exchange>(this.exchangesTable);
    for (const ex of all) {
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
    const all = await this.scanAll<Exchange>(this.exchangesTable);
    const organized: Exchange[] = [];
    const participating: Array<{ exchange: Exchange; participantId: string }> =
      [];

    for (const ex of all) {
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
    await this.enqueue(`ex:${exchange.id}`, async () => {
      await this.doc.send(
        new PutCommand({
          TableName: this.exchangesTable,
          Item: structuredClone(exchange),
        })
      );
    });
  }

  async updateExchange(
    exchangeId: string,
    mutator: (current: Exchange) => Exchange
  ): Promise<Exchange | null> {
    return this.enqueue(`ex:${exchangeId}`, async () => {
      const res = await this.doc.send(
        new GetCommand({
          TableName: this.exchangesTable,
          Key: { id: exchangeId },
        })
      );
      const existing = res.Item as Exchange | undefined;
      if (!existing) return null;
      const updated = mutator(structuredClone(existing));
      await this.doc.send(
        new PutCommand({
          TableName: this.exchangesTable,
          Item: updated,
        })
      );
      return structuredClone(updated);
    });
  }

  async getUserById(id: string): Promise<UserAccount | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.usersTable,
        Key: { id },
      })
    );
    return res.Item ? structuredClone(res.Item as UserAccount) : null;
  }

  async getUserByUsername(username: string): Promise<UserAccount | null> {
    const normalized = username.trim().toLowerCase();
    const matches = await this.scanAll<UserAccount>(this.usersTable, {
      FilterExpression: "#u = :username",
      ExpressionAttributeNames: { "#u": "username" },
      ExpressionAttributeValues: { ":username": normalized },
    });
    return matches[0] ? structuredClone(matches[0]) : null;
  }

  async getUserByCognitoSub(sub: string): Promise<UserAccount | null> {
    const matches = await this.scanAll<UserAccount>(this.usersTable, {
      FilterExpression: "#cs = :sub",
      ExpressionAttributeNames: { "#cs": "cognitoSub" },
      ExpressionAttributeValues: { ":sub": sub },
    });
    return matches[0] ? structuredClone(matches[0]) : null;
  }

  async saveUser(user: UserAccount): Promise<void> {
    await this.doc.send(
      new PutCommand({
        TableName: this.usersTable,
        Item: structuredClone(user),
      })
    );
  }
}
