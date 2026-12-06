import { and, eq, or, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { wallets, transactions, recurringRules, transactionTemplates } from '../../db/schema';
import {
  takaToPaisa,
  type CreateWalletInput,
  type Transaction,
  type UpdateWalletInput,
  type Wallet,
  type WalletStatement,
} from '@hisab/shared';
import { transactionsService } from '../transactions/transactions.service';
import { AppError } from '../../lib/errors';

/** Signed effect of a transaction on one wallet, in paisa (same rules as the balance formula). */
function walletDelta(t: Transaction, walletId: string): bigint {
  const amount = BigInt(t.amount);
  switch (t.type) {
    case 'income':
    case 'loan_in':
      return t.walletId === walletId ? amount : 0n;
    case 'expense':
    case 'loan_out':
    case 'saving':
      return t.walletId === walletId ? -amount : 0n;
    case 'transfer':
      if (t.walletId === walletId) return -amount;
      if (t.toWalletId === walletId) return amount;
      return 0n;
    default:
      return 0n;
  }
}

export class WalletsService {
  /**
   * Retrieves all active wallets for a user along with dynamically computed current balance.
   * Formula: opening_balance + income - expense - transfer_out + transfer_in
   */
  async getUserWallets(userId: string, { includeArchived = false } = {}) {
    const walletScope = includeArchived
      ? eq(wallets.userId, userId)
      : and(eq(wallets.userId, userId), eq(wallets.archived, false));

    // Subquery or aggregation for transactions delta
    const userWallets = await db
      .select({
        id: wallets.id,
        userId: wallets.userId,
        name: wallets.name,
        type: wallets.type,
        openingBalance: wallets.openingBalance,
        archived: wallets.archived,
        createdAt: wallets.createdAt,
        updatedAt: wallets.updatedAt,
      })
      .from(wallets)
      .where(walletScope)
      .orderBy(wallets.createdAt);

    if (userWallets.length === 0) {
      return [];
    }

    // Get all transactions involving this user's wallets to compute balances
    const deltas = await db
      .select({
        walletId: wallets.id,
        delta: sql<string>`COALESCE(SUM(
          CASE
            WHEN ${transactions.type} IN ('income', 'loan_in') AND ${transactions.walletId} = ${wallets.id} THEN ${transactions.amount}
            WHEN ${transactions.type} IN ('expense', 'loan_out', 'saving') AND ${transactions.walletId} = ${wallets.id} THEN -${transactions.amount}
            WHEN ${transactions.type} = 'transfer' AND ${transactions.walletId} = ${wallets.id} THEN -${transactions.amount}
            WHEN ${transactions.type} = 'transfer' AND ${transactions.toWalletId} = ${wallets.id} THEN ${transactions.amount}
            ELSE 0
          END
        ), 0)`,
      })
      .from(wallets)
      .leftJoin(
        transactions,
        or(
          eq(transactions.walletId, wallets.id),
          eq(transactions.toWalletId, wallets.id)
        )
      )
      .where(walletScope)
      .groupBy(wallets.id);

    const deltaMap = new Map<string, bigint>();
    for (const d of deltas) {
      deltaMap.set(d.walletId, BigInt(d.delta || '0'));
    }

    return userWallets.map((w) => {
      const delta = deltaMap.get(w.id) ?? 0n;
      const currentBalance = BigInt(w.openingBalance) + delta;
      return {
        ...w,
        openingBalance: w.openingBalance.toString(),
        currentBalance: currentBalance.toString(),
        createdAt: w.createdAt.toISOString(),
        updatedAt: w.updatedAt.toISOString(),
      };
    });
  }

  /**
   * Every transaction that touched a wallet (newest first) with its effect and
   * the running balance right after it. Works for archived wallets too.
   */
  async getWalletStatement(userId: string, walletId: string): Promise<WalletStatement | null> {
    const all = await this.getUserWallets(userId, { includeArchived: true });
    const wallet = all.find((w) => w.id === walletId);
    if (!wallet) return null;

    const txs = await transactionsService.getTransactions(userId, { walletId, limit: 1_000_000 });

    let running = BigInt(wallet.currentBalance);
    let totalIn = 0n;
    let totalOut = 0n;
    const entries = txs.map((transaction) => {
      const delta = walletDelta(transaction, walletId);
      const balanceAfter = running;
      running -= delta;
      if (delta > 0n) totalIn += delta;
      else totalOut -= delta;
      return { transaction, delta: delta.toString(), balanceAfter: balanceAfter.toString() };
    });

    return {
      wallet: wallet as Wallet,
      entries,
      totalIn: totalIn.toString(),
      totalOut: totalOut.toString(),
    };
  }

  async getWalletById(userId: string, walletId: string) {
    // Include archived so that archiving a wallet via PATCH still returns it
    const list = await this.getUserWallets(userId, { includeArchived: true });
    return list.find((w) => w.id === walletId) ?? null;
  }

  async createWallet(userId: string, input: CreateWalletInput) {
    const openingBalancePaisa = takaToPaisa(input.openingBalance ?? 0);

    const [created] = await db
      .insert(wallets)
      .values({
        userId,
        name: input.name,
        type: input.type,
        openingBalance: openingBalancePaisa,
      })
      .returning();

    return {
      ...created,
      openingBalance: created.openingBalance.toString(),
      currentBalance: created.openingBalance.toString(),
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async updateWallet(userId: string, walletId: string, input: UpdateWalletInput) {
    const existing = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return null;
    }

    const updateData: Partial<typeof wallets.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.name !== undefined) updateData.name = input.name;
    if (input.type !== undefined) updateData.type = input.type;
    if (input.openingBalance !== undefined) {
      updateData.openingBalance = takaToPaisa(input.openingBalance);
    }
    if (input.archived !== undefined) updateData.archived = input.archived;

    const [updated] = await db
      .update(wallets)
      .set(updateData)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .returning();

    return this.getWalletById(userId, updated.id);
  }

  async deleteWallet(userId: string, walletId: string) {
    const existing = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return null;
    }

    // Transactions, recurring bills and quick-add templates that use the wallet must be deleted first
    const [txCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          or(eq(transactions.walletId, walletId), eq(transactions.toWalletId, walletId))
        )
      );
    const [ruleCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(recurringRules)
      .where(and(eq(recurringRules.userId, userId), eq(recurringRules.walletId, walletId)));
    const [templateCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactionTemplates)
      .where(
        and(
          eq(transactionTemplates.userId, userId),
          or(eq(transactionTemplates.walletId, walletId), eq(transactionTemplates.toWalletId, walletId))
        )
      );

    if ((txCount?.count ?? 0) + (ruleCount?.count ?? 0) + (templateCount?.count ?? 0) > 0) {
      throw new AppError(
        'এই অ্যাকাউন্টে লেনদেন, নিয়মিত বিল বা দ্রুত-যোগ টেমপ্লেট আছে। আগে সেগুলো মুছুন, তারপর অ্যাকাউন্টটি মুছতে পারবেন।',
        409,
        'WALLET_HAS_ENTRIES'
      );
    }

    // Safe to delete completely
    await db
      .delete(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)));

    return { success: true };
  }
}

export const walletsService = new WalletsService();
