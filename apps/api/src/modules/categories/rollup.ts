import { eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { categories } from '../../db/schema';

/**
 * Helpers for rolling sub-categories up into their main category.
 *
 * Usage, in a query that already joins `categories` on the transaction:
 *   .leftJoin(parentCategories, parentCategoryJoin)
 * then select / group by the `topCategory` columns.
 */
export const parentCategories = alias(categories, 'parent_category');

/** Join condition for the (optional) main category of `categories`. */
export const parentCategoryJoin = eq(categories.parentId, parentCategories.id);

/** The main category: the parent for a sub-category, the category itself otherwise. */
export const topCategory = {
  id: sql<string>`COALESCE(${parentCategories.id}, ${categories.id})`,
  name: sql<string>`COALESCE(${parentCategories.name}, ${categories.name})`,
  shortLabel: sql<string>`COALESCE(${parentCategories.shortLabel}, ${categories.shortLabel})`,
  color: sql<number>`COALESCE(${parentCategories.color}, ${categories.color})`,
};

/** `topCategory` columns for a GROUP BY. */
export const topCategoryGroupBy = [topCategory.id, topCategory.name, topCategory.shortLabel, topCategory.color];
