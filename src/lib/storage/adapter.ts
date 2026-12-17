import type { Exchange, UserAccount } from "../types";

export interface StorageAdapter {
  getExchangeByOrganizerCode(code: string): Promise<Exchange | null>;
  getExchangeByJoinCode(joinCode: string): Promise<Exchange | null>;
  getExchangeByRevealToken(
    token: string
  ): Promise<{ exchange: Exchange; participantId: string } | null>;
  listExchangesForUser(userId: string): Promise<{
    organized: Exchange[];
    participating: Array<{ exchange: Exchange; participantId: string }>;
  }>;
  saveExchange(exchange: Exchange): Promise<void>;
  updateExchange(
    exchangeId: string,
    mutator: (current: Exchange) => Exchange
  ): Promise<Exchange | null>;
  getUserById(id: string): Promise<UserAccount | null>;
  getUserByUsername(username: string): Promise<UserAccount | null>;
  getUserByCognitoSub(sub: string): Promise<UserAccount | null>;
  saveUser(user: UserAccount): Promise<void>;
}
