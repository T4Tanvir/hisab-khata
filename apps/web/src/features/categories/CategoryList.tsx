import React, { useMemo } from 'react';
import type { Category } from '@hisab/shared';
import { CategoryChip } from '@/components/CategoryChip';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { buildCategoryTree } from './tree';

interface CategoryListProps {
  categories: Category[];
  onDelete?: (id: string) => void;
  onEdit?: (category: Category) => void;
  /** Add a sub-category under this main category */
  onAddSub?: (parent: Category) => void;
  title: string;
}

const iconBtn = 'text-muted-foreground p-1 rounded-md transition-colors hover:bg-secondary/60';

export const CategoryList: React.FC<CategoryListProps> = ({ categories, onDelete, onEdit, onAddSub, title }) => {
  const { t, formatNumber } = useLanguage();
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  const actions = (cat: Category, isMain: boolean) => (
    <div className="flex items-center shrink-0">
      {isMain && onAddSub && (
        <button onClick={() => onAddSub(cat)} title={t.categories.addSub} className={`${iconBtn} hover:text-primary`}>
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}
      {onEdit && (
        <button onClick={() => onEdit(cat)} title={t.common.editAction} className={`${iconBtn} hover:text-primary`}>
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {onDelete && (
        <button onClick={() => onDelete(cat.id)} title={t.common.deleteAction} className={`${iconBtn} hover:text-destructive`}>
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center justify-between">
          <span>{title}</span>
          <span className="text-xs font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {interpolate(t.categories.count, { count: formatNumber(categories.length) })}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {tree.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">{t.categories.empty}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 items-start">
            {tree.map((cat) => (
              <div key={cat.id} className="rounded-lg border border-border bg-card/60">
                <div className="flex items-center justify-between p-2.5 hover:bg-secondary/40 transition-colors rounded-t-lg">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CategoryChip label={cat.shortLabel} color={cat.color} size="sm" />
                    <span className="text-sm font-semibold text-foreground truncate" title={cat.name}>
                      {cat.name}
                    </span>
                  </div>
                  {actions(cat, true)}
                </div>
                {cat.children.length > 0 && (
                  <ul
                    className="border-t border-border/60 py-1 pl-4 ml-3 border-l-2"
                    style={{ borderLeftColor: `var(--c${cat.color || 1})` }}
                    aria-label={t.categories.subcategories}
                  >
                    {cat.children.map((sub) => (
                      <li key={sub.id} className="flex items-center justify-between py-1 pr-2 gap-2">
                        <span className="text-xs text-foreground truncate" title={sub.name}>
                          {sub.name}
                        </span>
                        {actions(sub, false)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
