import React, { useMemo } from 'react';
import type { Category } from '@hisab/shared';
import { Check } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { buildCategoryTree } from './tree';

interface CategoryPickerProps {
  /** Categories of one type (income or expense) */
  categories: Category[];
  value: string | null | undefined;
  onChange: (categoryId: string) => void;
  emptyText?: string;
}

const chipClass = (selected: boolean) =>
  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
    selected
      ? 'border-primary bg-primary/10 text-primary font-bold shadow-sm ring-1 ring-primary'
      : 'border-border/60 bg-muted/30 text-foreground hover:bg-accent'
  }`;

/**
 * Two-level category chips: a row of main categories and, once a main category
 * with sub-categories is chosen, a second row with its sub-categories.
 * Picking a sub-category is optional; the main category alone is a valid choice.
 */
export const CategoryPicker: React.FC<CategoryPickerProps> = ({ categories, value, onChange, emptyText }) => {
  const { t } = useLanguage();
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  // The main category that is "open": the selected one, or the parent of the selected sub-category
  const activeMain = tree.find((n) => n.id === value || n.children.some((c) => c.id === value));

  if (tree.length === 0) {
    return (
      <div className="p-1 border rounded-xl bg-card">
        <p className="text-xs text-muted-foreground p-2">{emptyText ?? t.transactions.noCategoriesCreated}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1 border rounded-xl bg-card">
        {tree.map((c) => {
          const isSelected = activeMain?.id === c.id;
          return (
            <button type="button" key={c.id} onClick={() => onChange(c.id)} className={chipClass(isSelected)}>
              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: `var(--c${c.color || 1})` }} />
              <span>{c.name}</span>
              {c.children.length > 0 && (
                <span className="text-[10px] text-muted-foreground">+{c.children.length}</span>
              )}
              {isSelected && value === c.id && <Check className="h-3 w-3 ml-0.5 text-primary" />}
            </button>
          );
        })}
      </div>

      {activeMain && activeMain.children.length > 0 && (
        <div className="pl-2 border-l-2 space-y-1" style={{ borderColor: `var(--c${activeMain.color || 1})` }}>
          <p className="text-[11px] text-muted-foreground">
            {interpolate(t.categories.pickSubOptional, { name: activeMain.name })}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {activeMain.children.map((sub) => {
              const isSelected = value === sub.id;
              return (
                <button type="button" key={sub.id} onClick={() => onChange(sub.id)} className={chipClass(isSelected)}>
                  <span>{sub.name}</span>
                  {isSelected && <Check className="h-3 w-3 ml-0.5 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
