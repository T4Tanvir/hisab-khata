import { db } from './client';
import { wallets } from './schema';
import { ensureDefaultCategoryTree } from './category-tree';

export async function seedNewUserData(userId: string) {
  // 1. Create a default "নগদ" cash wallet
  await db.insert(wallets).values({
    userId,
    name: 'নগদ',
    type: 'cash',
    openingBalance: 0n,
  });

  // 2. Default categories: main categories with their sub-categories
  await ensureDefaultCategoryTree(userId);
}
