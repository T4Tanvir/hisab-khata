import { and, eq, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { categories, transactions, budgets, recurringRules, transactionTemplates } from '../../db/schema';
import { AppError } from '../../lib/errors';
import type { CreateCategoryInput, UpdateCategoryInput, CategoryType } from '@hisab/shared';

const CHILDREN_BLOCK_MESSAGE = 'এই ক্যাটাগরির নিচে সাব-ক্যাটাগরি আছে। আগে সাব-ক্যাটাগরিগুলো মুছুন বা সরান।';

export class CategoriesService {
  async getUserCategories(userId: string, type?: CategoryType) {
    const conditions = [eq(categories.userId, userId), eq(categories.archived, false)];
    if (type) {
      conditions.push(eq(categories.type, type));
    }

    const list = await db
      .select({
        id: categories.id,
        userId: categories.userId,
        name: categories.name,
        type: categories.type,
        shortLabel: categories.shortLabel,
        color: categories.color,
        parentId: categories.parentId,
        archived: categories.archived,
        createdAt: categories.createdAt,
        updatedAt: categories.updatedAt,
      })
      .from(categories)
      .where(and(...conditions))
      .orderBy(categories.createdAt);

    return list.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
  }

  async getCategoryById(userId: string, categoryId: string) {
    const [cat] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .limit(1);

    if (!cat) return null;

    return {
      ...cat,
      createdAt: cat.createdAt.toISOString(),
      updatedAt: cat.updatedAt.toISOString(),
    };
  }

  async createCategory(userId: string, input: CreateCategoryInput) {
    // A sub-category takes its main category's type and colour
    const parent = input.parentId ? await this.assertValidParent(userId, input.parentId, null) : null;

    const [created] = await db
      .insert(categories)
      .values({
        userId,
        name: input.name,
        type: parent ? parent.type : input.type,
        shortLabel: input.shortLabel,
        color: parent ? parent.color : input.color,
        parentId: parent ? parent.id : null,
      })
      .returning();

    return {
      ...created,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async updateCategory(userId: string, categoryId: string, input: UpdateCategoryInput) {
    const existing = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return null;
    }

    // Changing income <-> expense would silently re-classify every transaction
    // and budget already recorded under this category, so only allow it when unused.
    if (input.type !== undefined && input.type !== existing[0].type && !existing[0].parentId) {
      const children = await db
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.parentId, categoryId), eq(categories.userId, userId)));
      const inUse = [categoryId, ...children.map((c) => c.id)];
      if ((await Promise.all(inUse.map((id) => this.isCategoryInUse(id)))).some(Boolean)) {
        throw new AppError(
          'এই ক্যাটাগরিতে লেনদেন বা বাজেট আছে, তাই এর ধরন (আয়/খরচ) পরিবর্তন করা যাবে না। নতুন একটি ক্যাটাগরি তৈরি করুন।',
          409,
          'CATEGORY_TYPE_LOCKED'
        );
      }
    }

    const updateData: Partial<typeof categories.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.name !== undefined) updateData.name = input.name;
    if (input.type !== undefined) updateData.type = input.type;
    if (input.shortLabel !== undefined) updateData.shortLabel = input.shortLabel;
    if (input.color !== undefined) updateData.color = input.color;
    if (input.archived !== undefined) updateData.archived = input.archived;

    // Moving under a main category (or back to the top level)
    if (input.parentId !== undefined && input.parentId !== existing[0].parentId) {
      if (input.parentId) {
        if (await this.hasActiveChildren(userId, categoryId)) {
          throw new AppError(
            'এই ক্যাটাগরির নিজের সাব-ক্যাটাগরি আছে, তাই একে অন্য ক্যাটাগরির নিচে রাখা যাবে না।',
            409,
            'CATEGORY_HAS_CHILDREN'
          );
        }
        const parent = await this.assertValidParent(userId, input.parentId, categoryId);
        const effectiveType = input.type ?? existing[0].type;
        if (parent.type !== effectiveType) {
          throw new AppError('মূল ক্যাটাগরি আর সাব-ক্যাটাগরির ধরন (আয়/খরচ) একই হতে হবে।', 400, 'CATEGORY_PARENT_TYPE');
        }
        updateData.parentId = parent.id;
        updateData.color = parent.color;
      } else {
        updateData.parentId = null;
      }
    } else if (existing[0].parentId && (input.color !== undefined || input.type !== undefined)) {
      // A sub-category's type and colour follow its main category
      delete updateData.color;
      delete updateData.type;
    }

    if (input.archived === true && (await this.hasActiveChildren(userId, categoryId))) {
      throw new AppError(CHILDREN_BLOCK_MESSAGE, 409, 'CATEGORY_HAS_CHILDREN');
    }

    const [updated] = await db
      .update(categories)
      .set(updateData)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .returning();

    // Keep sub-categories in step with their main category
    if (!updated.parentId && (input.color !== undefined || input.type !== undefined)) {
      await db
        .update(categories)
        .set({ color: updated.color, type: updated.type, updatedAt: new Date() })
        .where(and(eq(categories.parentId, categoryId), eq(categories.userId, userId)));
    }

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async deleteCategory(userId: string, categoryId: string) {
    const existing = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return null;
    }

    if (await this.hasActiveChildren(userId, categoryId)) {
      throw new AppError(CHILDREN_BLOCK_MESSAGE, 409, 'CATEGORY_HAS_CHILDREN');
    }

    // Transactions, recurring bills and quick-add templates that use the category must be deleted first
    if (await this.hasEntries(userId, categoryId)) {
      throw new AppError(
        'এই ক্যাটাগরিতে লেনদেন, নিয়মিত বিল বা দ্রুত-যোগ টেমপ্লেট আছে। আগে সেগুলো মুছুন, তারপর ক্যাটাগরিটি মুছতে পারবেন।',
        409,
        'CATEGORY_HAS_ENTRIES'
      );
    }

    // Nothing uses it: delete (its budgets go with it)
    await db
      .delete(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)));

    return { success: true };
  }

  /** The parent must be the user's own, active main category, and not the category itself. */
  private async assertValidParent(userId: string, parentId: string, selfId: string | null) {
    if (selfId && parentId === selfId) {
      throw new AppError('ক্যাটাগরি নিজের সাব-ক্যাটাগরি হতে পারে না।', 400, 'CATEGORY_PARENT_INVALID');
    }
    const [parent] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, parentId), eq(categories.userId, userId)))
      .limit(1);
    if (!parent || parent.archived) {
      throw new AppError('মূল ক্যাটাগরি পাওয়া যায়নি।', 404, 'CATEGORY_PARENT_NOT_FOUND');
    }
    if (parent.parentId) {
      throw new AppError('সাব-ক্যাটাগরির নিচে আরেকটি সাব-ক্যাটাগরি রাখা যায় না।', 400, 'CATEGORY_PARENT_INVALID');
    }
    return parent;
  }

  private async hasActiveChildren(userId: string, categoryId: string): Promise<boolean> {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          eq(categories.parentId, categoryId),
          eq(categories.archived, false),
          ne(categories.id, categoryId)
        )
      );
    return (row?.count ?? 0) > 0;
  }

  /** True while transactions, recurring bills or quick-add templates use the category */
  private async hasEntries(userId: string, categoryId: string): Promise<boolean> {
    const [tx] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactions)
      .where(and(eq(transactions.userId, userId), eq(transactions.categoryId, categoryId)));
    const [rules] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(recurringRules)
      .where(and(eq(recurringRules.userId, userId), eq(recurringRules.categoryId, categoryId)));
    const [templates] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactionTemplates)
      .where(and(eq(transactionTemplates.userId, userId), eq(transactionTemplates.categoryId, categoryId)));
    return (tx?.count ?? 0) + (rules?.count ?? 0) + (templates?.count ?? 0) > 0;
  }

  private async isCategoryInUse(categoryId: string): Promise<boolean> {
    const [txCheck] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactions)
      .where(eq(transactions.categoryId, categoryId));

    const [budgetCheck] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(budgets)
      .where(eq(budgets.categoryId, categoryId));

    // Recurring rules reference categories with ON DELETE RESTRICT
    const [ruleCheck] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(recurringRules)
      .where(eq(recurringRules.categoryId, categoryId));

    // A template keeps its type, so it must not end up pointing at a category of the other kind
    const [templateCheck] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(transactionTemplates)
      .where(eq(transactionTemplates.categoryId, categoryId));

    return (
      (txCheck?.count ?? 0) > 0 ||
      (budgetCheck?.count ?? 0) > 0 ||
      (ruleCheck?.count ?? 0) > 0 ||
      (templateCheck?.count ?? 0) > 0
    );
  }
}

export const categoriesService = new CategoriesService();
