import type { Category } from '@hisab/shared';

export interface CategoryNode extends Category {
  /** Sub-categories, in the order they came in */
  children: Category[];
}

/**
 * Groups a flat category list into main categories with their sub-categories.
 * A sub-category whose main category is not in the list (e.g. archived) is
 * shown as a main category so it never disappears.
 */
export function buildCategoryTree(list: Category[]): CategoryNode[] {
  const ids = new Set(list.map((c) => c.id));
  const nodes = new Map<string, CategoryNode>();
  const order: CategoryNode[] = [];

  for (const c of list) {
    if (!c.parentId || !ids.has(c.parentId)) {
      const node: CategoryNode = { ...c, children: [] };
      nodes.set(c.id, node);
      order.push(node);
    }
  }
  for (const c of list) {
    if (c.parentId && ids.has(c.parentId)) nodes.get(c.parentId)?.children.push(c);
  }
  return order;
}

/** "Main › Sub" for a sub-category, the plain name otherwise. */
export function categoryPath(name: string | null | undefined, parentName?: string | null): string {
  if (!name) return '';
  return parentName ? `${parentName} › ${name}` : name;
}
