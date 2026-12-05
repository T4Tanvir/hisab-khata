/**
 * One-off backfill: gives every existing user the default category tree
 * (new main categories and sub-categories, plus the legacy renames).
 * Idempotent, so it is safe to run again.
 *
 *   pnpm --filter @hisab/api db:backfill-categories
 *
 * Run it after `db:migrate` (it needs the categories.parent_id column).
 */
import { user } from './schema';
import { db } from './client';
import { ensureDefaultCategoryTree } from './category-tree';

async function main() {
  const users = await db.select({ id: user.id }).from(user);
  let totalCreated = 0;
  let totalRenamed = 0;

  for (const u of users) {
    const { created, renamed } = await db.transaction((tx) => ensureDefaultCategoryTree(u.id, tx));
    totalCreated += created;
    totalRenamed += renamed;
    console.log(`${u.id}: +${created} created, ${renamed} renamed`);
  }

  console.log(`Done. ${users.length} users, ${totalCreated} categories created, ${totalRenamed} renamed.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
