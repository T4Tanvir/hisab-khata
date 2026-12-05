import React, { useState } from 'react';
import type { ReportCategory } from '@hisab/shared';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { fillSlots } from '@/lib/fill-slots';
import { Money } from '@/components/Money';
import { CategoryChip } from '@/components/CategoryChip';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CategorySpendListProps {
  categories: ReportCategory[];
}

/** Budget comparison text for one category, or null when it had no budget. */
const BudgetNote: React.FC<{ category: ReportCategory }> = ({ category }) => {
  const { t, formatNumber } = useLanguage();
  if (!category.budget || !category.budgetSpent) return null;
  const budget = BigInt(category.budget);
  const spent = BigInt(category.budgetSpent);
  if (budget <= 0n) return null;

  const pct = Math.round(Number((spent * 100n) / budget));
  if (spent > budget) {
    return (
      <span className="inline-flex items-center gap-1 text-destructive font-medium">
        <AlertCircle className="h-3 w-3" />
        {fillSlots(t.reports.overBudgetBy, { amount: <Money amount={(spent - budget).toString()} /> })}
      </span>
    );
  }
  return <span>{interpolate(t.reports.ofBudget, { pct: formatNumber(pct) })}</span>;
};

/** Drill-down: how a main category's total splits across its sub-categories. */
const SubcategoryBreakdown: React.FC<{ category: ReportCategory }> = ({ category }) => {
  const { t, formatNumber } = useLanguage();
  const total = BigInt(category.total);
  return (
    <ul
      className="mt-2 ml-9 pl-3 border-l-2 space-y-1.5"
      style={{ borderColor: `var(--c${category.color || 1})` }}
    >
      {category.subcategories.map((sub) => {
        const amount = BigInt(sub.total);
        const pct = total > 0n ? Math.round(Number((amount * 1000n) / total) / 10) : 0;
        // Spending booked directly on the main category (no sub-category chosen)
        const name = sub.categoryId === category.categoryId ? t.reports.directOnMain : sub.name;
        return (
          <li key={sub.categoryId} className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-foreground">
              {name}
              <span className="text-muted-foreground"> · {formatNumber(pct)}%</span>
            </span>
            <span className="shrink-0 tabular-nums text-foreground font-medium">
              <Money amount={sub.total} />
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export const CategorySpendList: React.FC<CategorySpendListProps> = ({ categories }) => {
  const { t, formatNumber } = useLanguage();
  const maxShare = Math.max(...categories.map((c) => c.share), 1);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg font-bold font-display">{t.reports.whereTitle}</CardTitle>
        <p className="text-xs text-muted-foreground mt-0.5">{t.reports.whereSubtitle}</p>
      </CardHeader>
      <CardContent className="pt-0">
        {categories.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">{t.reports.noExpenseData}</p>
        ) : (
          <ul className="divide-y divide-border/50">
            {categories.map((c) => {
              const hasSubs = (c.subcategories?.length ?? 0) > 0;
              const isOpen = open.has(c.categoryId);
              return (
              <li key={c.categoryId} className="py-3 first:pt-0 last:pb-0">
                <div
                  className={`flex items-center gap-3 ${hasSubs ? 'cursor-pointer' : ''}`}
                  {...(hasSubs
                    ? {
                        role: 'button',
                        tabIndex: 0,
                        'aria-expanded': isOpen,
                        title: t.reports.showSubcategories,
                        onClick: () => toggle(c.categoryId),
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggle(c.categoryId);
                          }
                        },
                      }
                    : {})}
                >
                  <CategoryChip label={c.shortLabel || c.name.slice(0, 1)} color={c.color || 1} size="sm" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-semibold text-foreground flex items-center gap-1">
                        {c.name}
                        {hasSubs && (
                          <ChevronDown
                            className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        )}
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                        <Money amount={c.total} />
                      </span>
                    </div>
                    {/* Share bar: identity colour of the category; length relative to the biggest */}
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(c.share / maxShare) * 100}%`, background: `var(--c${c.color || 1})` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                      <span>
                        <span className="font-semibold text-foreground">{formatNumber(Math.round(c.share))}%</span>
                        {' · '}
                        {interpolate(t.reports.txCountShort, { count: formatNumber(c.txCount) })}
                      </span>
                      <BudgetNote category={c} />
                    </div>
                  </div>
                </div>
                {hasSubs && isOpen && <SubcategoryBreakdown category={c} />}
              </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
