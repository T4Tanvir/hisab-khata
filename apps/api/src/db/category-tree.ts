import { and, eq } from 'drizzle-orm';
import {
  DEFAULT_CATEGORY_TREE,
  LEGACY_DEFAULT_RENAMES,
  TRANSFER_FEE_CATEGORY,
  type CategoryType,
} from '@hisab/shared';
import { db } from './client';
import { categories } from './schema';

/** The db itself or an open transaction. */
export type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

type CategoryRow = {
  id: string;
  name: string;
  type: CategoryType;
  parentId: string | null;
  archived: boolean;
};

// Bengali text can be stored in different Unicode forms (e.g. য় vs য + ়): compare NFC.
const norm = (s: string) => s.normalize('NFC').trim();

async function loadUserCategories(userId: string, ex: DbExecutor): Promise<CategoryRow[]> {
  return ex
    .select({
      id: categories.id,
      name: categories.name,
      type: categories.type,
      parentId: categories.parentId,
      archived: categories.archived,
    })
    .from(categories)
    .where(eq(categories.userId, userId));
}

/**
 * Makes sure a user has the default category tree (main categories and their
 * sub-categories). Safe to run any number of times:
 * - a category whose name is still exactly a legacy default is renamed to its new name
 * - missing main categories / sub-categories are created
 * - a default the user deleted (archived) is NOT re-created
 * - categories the user created themselves are never touched
 *
 * Returns how many categories were created and renamed.
 */
export async function ensureDefaultCategoryTree(userId: string, ex: DbExecutor = db) {
  let created = 0;
  let renamed = 0;
  const rows = await loadUserCategories(userId, ex);

  // 1. Legacy renames (only main categories with the exact old name)
  for (const [oldName, newName] of Object.entries(LEGACY_DEFAULT_RENAMES)) {
    const old = rows.find((r) => r.parentId === null && norm(r.name) === norm(oldName));
    if (!old) continue;
    const clash = rows.some(
      (r) => r.parentId === null && r.type === old.type && norm(r.name) === norm(newName)
    );
    if (clash) continue;
    await ex
      .update(categories)
      .set({ name: newName, updatedAt: new Date() })
      .where(and(eq(categories.id, old.id), eq(categories.userId, userId)));
    old.name = newName;
    renamed++;
  }

  // 2. Main categories, then their sub-categories
  for (const def of DEFAULT_CATEGORY_TREE) {
    const matches = rows.filter(
      (r) => r.parentId === null && r.type === def.type && norm(r.name) === norm(def.name)
    );
    let parent = matches.find((r) => !r.archived);
    if (!parent) {
      if (matches.length > 0) continue; // the user deleted this default: respect that
      const [inserted] = await ex
        .insert(categories)
        .values({ userId, name: def.name, shortLabel: def.shortLabel, color: def.color, type: def.type })
        .returning({ id: categories.id });
      parent = { id: inserted.id, name: def.name, type: def.type, parentId: null, archived: false };
      rows.push(parent);
      created++;
    }

    for (const child of def.children) {
      const exists = rows.some((r) => r.parentId === parent.id && norm(r.name) === norm(child.name));
      if (exists) continue; // active, or archived by the user
      const [inserted] = await ex
        .insert(categories)
        .values({
          userId,
          name: child.name,
          shortLabel: child.shortLabel,
          color: def.color,
          type: def.type,
          parentId: parent.id,
        })
        .returning({ id: categories.id });
      rows.push({ id: inserted.id, name: child.name, type: def.type, parentId: parent.id, archived: false });
      created++;
    }
  }

  return { created, renamed };
}

/**
 * Category id that an automatic transfer fee is booked under:
 * "ফি ও চার্জ › bKash ও ব্যাংক চার্জ". Active categories only; whatever is
 * missing is created (even if the user once deleted it), because a fee must
 * always land in an expense category.
 */
export async function getTransferFeeCategoryId(userId: string, ex: DbExecutor = db): Promise<string> {
  const rows = (await loadUserCategories(userId, ex)).filter((r) => !r.archived);
  const def = DEFAULT_CATEGORY_TREE.find((p) => p.name === TRANSFER_FEE_CATEGORY.parent)!;
  const childDef = def.children.find((c) => c.name === TRANSFER_FEE_CATEGORY.child)!;

  let parent = rows.find(
    (r) => r.parentId === null && r.type === 'expense' && norm(r.name) === norm(def.name)
  );
  if (!parent) {
    const [inserted] = await ex
      .insert(categories)
      .values({ userId, name: def.name, shortLabel: def.shortLabel, color: def.color, type: 'expense' })
      .returning({ id: categories.id });
    parent = { id: inserted.id, name: def.name, type: 'expense', parentId: null, archived: false };
  }

  const child = rows.find((r) => r.parentId === parent.id && norm(r.name) === norm(childDef.name));
  if (child) return child.id;

  const [inserted] = await ex
    .insert(categories)
    .values({
      userId,
      name: childDef.name,
      shortLabel: childDef.shortLabel,
      color: def.color,
      type: 'expense',
      parentId: parent.id,
    })
    .returning({ id: categories.id });
  return inserted.id;
}
