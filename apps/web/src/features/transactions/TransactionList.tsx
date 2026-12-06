import React, { useMemo } from 'react';
import type { Transaction } from '@hisab/shared';
import { TransactionRow } from './TransactionRow';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { Button } from '@/components/ui/button';
import { Money } from '@/components/Money';
import { Receipt, Plus } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  isLoading?: boolean;
  onEdit?: (tx: Transaction) => void;
  /** Start a new transaction from a copy of this one */
  onCopy?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  onAddNew?: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  isLoading,
  onEdit,
  onCopy,
  onDelete,
  onAddNew,
}) => {
  const { t, formatDateStr, formatNumber } = useLanguage();

  // Group transactions by occurredOn date
  const groupedByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of transactions) {
      const list = map.get(tx.occurredOn) || [];
      list.push(tx);
      map.set(tx.occurredOn, list);
    }
    // Sorted by date desc, with the day's income and expense totals (paisa).
    // Transfers only move money between the user's own accounts, so they count in neither.
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, items]) => {
        let expense = 0n;
        let income = 0n;
        for (const tx of items) {
          if (tx.type === 'expense') expense += BigInt(tx.amount);
          else if (tx.type === 'income') income += BigInt(tx.amount);
        }
        return { date, items, expense, income };
      });
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-16 rounded-xl border bg-card/60 animate-pulse flex items-center px-4 justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-muted" />
                <div className="h-3 w-20 rounded bg-muted" />
              </div>
            </div>
            <div className="h-5 w-24 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center border rounded-2xl bg-card border-dashed">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground mb-4">
          <Receipt className="h-7 w-7 stroke-[1.5]" />
        </div>
        <h3 className="text-lg font-bold font-display text-foreground">
          {t.transactions.emptyTitle}
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-6">
          {t.transactions.emptyHint}
        </p>
        {onAddNew && (
          <Button onClick={onAddNew} className="gap-2 shadow-sm">
            <Plus className="h-4 w-4" />
            {t.transactions.addNew}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupedByDate.map(({ date, items, expense, income }) => {
        return (
          <div key={date} className="space-y-2.5">
            {/* তারিখ হেডার: দিনের মোট খরচ, আয় আর লেনদেনের সংখ্যা */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
              <h4 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                {formatDateStr(date)}
              </h4>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                {expense > 0n && (
                  <span className="text-muted-foreground">
                    {t.transactions.typeExpense}{' '}
                    <Money amount={expense} type="expense" className="text-sm font-bold" />
                  </span>
                )}
                {income > 0n && (
                  <span className="text-muted-foreground">
                    {t.transactions.typeIncome}{' '}
                    <Money amount={income} type="income" className="text-sm font-bold" />
                  </span>
                )}
                <span className="text-muted-foreground/75 font-mono">
                  {interpolate(t.transactions.dayCount, { count: formatNumber(items.length) })}
                </span>
              </div>
            </div>

            {/* ঐ তারিখের লেনদেনের তালিকা */}
            <div className="space-y-2">
              {items.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  onEdit={onEdit}
                  onCopy={onCopy}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
