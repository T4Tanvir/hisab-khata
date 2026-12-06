import { and, asc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../db/client';
import { transactionTemplates, wallets, categories } from '../../db/schema';
import { AppError } from '../../lib/errors';
import {
  takaToPaisa,
  type CreateTemplateInput,
  type UpdateTemplateInput,
  type TransactionTemplate,
} from '@hisab/shared';

const toWallets = alias(wallets, 'template_to_wallets');

function selectTemplates() {
  return db
    .select({
      id: transactionTemplates.id,
      name: transactionTemplates.name,
      type: transactionTemplates.type,
      amount: transactionTemplates.amount,
      walletId: transactionTemplates.walletId,
      walletName: wallets.name,
      toWalletId: transactionTemplates.toWalletId,
      toWalletName: toWallets.name,
      categoryId: transactionTemplates.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      note: transactionTemplates.note,
    })
    .from(transactionTemplates)
    .innerJoin(wallets, eq(transactionTemplates.walletId, wallets.id))
    .leftJoin(toWallets, eq(transactionTemplates.toWalletId, toWallets.id))
    .leftJoin(categories, eq(transactionTemplates.categoryId, categories.id));
}

type Row = Awaited<ReturnType<typeof selectTemplates>>[number];

const toTemplate = (r: Row): TransactionTemplate => ({ ...r, amount: r.amount === null ? null : r.amount.toString() });

export class TemplatesService {
  async list(userId: string): Promise<TransactionTemplate[]> {
    const rows = await selectTemplates()
      .where(eq(transactionTemplates.userId, userId))
      .orderBy(asc(transactionTemplates.createdAt));
    return rows.map(toTemplate);
  }

  async create(userId: string, input: CreateTemplateInput): Promise<TransactionTemplate> {
    const isTransfer = input.type === 'transfer';
    await this.assertWallet(userId, input.walletId);
    if (isTransfer) await this.assertWallet(userId, input.toWalletId!);
    else await this.assertCategory(userId, input.categoryId!, input.type);

    const [created] = await db
      .insert(transactionTemplates)
      .values({
        userId,
        name: input.name,
        type: input.type,
        amount: input.amount ? takaToPaisa(input.amount) : null,
        walletId: input.walletId,
        toWalletId: isTransfer ? input.toWalletId! : null,
        categoryId: isTransfer ? null : input.categoryId!,
        note: input.note?.trim() || null,
      })
      .returning({ id: transactionTemplates.id });
    return (await this.get(userId, created.id))!;
  }

  async update(userId: string, id: string, input: UpdateTemplateInput): Promise<TransactionTemplate | null> {
    const set: Partial<typeof transactionTemplates.$inferInsert> = { updatedAt: new Date() };
    if (input.name !== undefined) set.name = input.name;
    if (input.amount !== undefined) set.amount = input.amount ? takaToPaisa(input.amount) : null;
    const [updated] = await db
      .update(transactionTemplates)
      .set(set)
      .where(and(eq(transactionTemplates.id, id), eq(transactionTemplates.userId, userId)))
      .returning({ id: transactionTemplates.id });
    return updated ? this.get(userId, id) : null;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const [deleted] = await db
      .delete(transactionTemplates)
      .where(and(eq(transactionTemplates.id, id), eq(transactionTemplates.userId, userId)))
      .returning({ id: transactionTemplates.id });
    return !!deleted;
  }

  private async get(userId: string, id: string): Promise<TransactionTemplate | null> {
    const [row] = await selectTemplates()
      .where(and(eq(transactionTemplates.id, id), eq(transactionTemplates.userId, userId)))
      .limit(1);
    return row ? toTemplate(row) : null;
  }

  private async assertWallet(userId: string, walletId: string) {
    const [w] = await db
      .select({ archived: wallets.archived })
      .from(wallets)
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .limit(1);
    if (!w || w.archived) throw new AppError('ওয়ালেটটি পাওয়া যায়নি বা নিষ্ক্রিয়', 400, 'TEMPLATE_WALLET_INVALID');
  }

  private async assertCategory(userId: string, categoryId: string, type: string) {
    const [c] = await db
      .select({ type: categories.type, archived: categories.archived })
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .limit(1);
    if (!c || c.archived || c.type !== type) {
      throw new AppError('ক্যাটাগরিটি পাওয়া যায়নি বা এই ধরনের নয়', 400, 'TEMPLATE_CATEGORY_INVALID');
    }
  }
}

export const templatesService = new TemplatesService();
