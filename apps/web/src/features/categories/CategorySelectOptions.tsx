import React, { useMemo } from 'react';
import type { Category } from '@hisab/shared';
import { buildCategoryTree } from './tree';

interface CategorySelectOptionsProps {
  categories: Category[];
  /** Append the short label, e.g. "Food (FO)" */
  withShortLabel?: boolean;
}

/**
 * <option>s for a native <select>: each main category followed by its
 * sub-categories, indented. Both levels are selectable.
 */
export const CategorySelectOptions: React.FC<CategorySelectOptionsProps> = ({ categories, withShortLabel = false }) => {
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const label = (c: Category) => (withShortLabel && c.shortLabel ? `${c.name} (${c.shortLabel})` : c.name);
  return (
    <>
      {tree.map((main) => (
        <React.Fragment key={main.id}>
          <option value={main.id}>{label(main)}</option>
          {main.children.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {`   › ${label(sub)}`}
            </option>
          ))}
        </React.Fragment>
      ))}
    </>
  );
};
