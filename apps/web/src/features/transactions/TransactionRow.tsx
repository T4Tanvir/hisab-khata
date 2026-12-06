import React from 'react';
import { Link } from 'react-router-dom';
import type { Transaction } from '@hisab/shared';
import { Money } from '@/components/Money';
import { CategoryChip } from '@/components/CategoryChip';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/hooks/useLanguage';
import { isInflowType, isOutflowType, signedAmount } from '@/lib/transaction-sign';
import { loanOrSavingLabel } from '@/lib/transaction-label';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Pencil,
  Copy,
  Trash2,
  HandCoins,
  PiggyBank,
} from 'lucide-react';

interface TransactionRowProps {
  transaction: Transaction;
  onEdit?: (tx: Transaction) => void;
  /** Start a new transaction from a copy of this one (income / expense / transfer only) */
  onCopy?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  /** Show the date under the title (lists that aren't grouped by day) */
  showDate?: boolean;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  onEdit,
  onCopy,
  onDelete,
  showDate = false,
}) => {
  const { t, formatDateStr } = useLanguage();
  // Compared as a plain string: 'saving' (goal contribution) may not be in the shared union yet
  const txType: string = transaction.type;
  const isSaving = txType === 'saving';
  const isIncome = isInflowType(txType);
  // Outflows that count as spending (saving is an outflow but not an expense)
  const isExpense = isOutflowType(txType) && !isSaving;
  const isTransfer = txType === 'transfer';
  const isLoan = !!transaction.loanId || txType === 'loan_in' || txType === 'loan_out';
  // Loan and goal rows come from their own pages, so only these types can be copied
  const canCopy = !!onCopy && (txType === 'income' || txType === 'expense' || txType === 'transfer');

  return (
    <div className="group flex items-center justify-between p-3 sm:p-4 rounded-xl border bg-card hover:bg-accent/40 transition-colors gap-2.5 sm:gap-3">
      {/* বাম পাশে আইকন ও বিবরণ */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div
          className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${
            isIncome
              ? 'bg-pos/10 text-pos'
              : isExpense
              ? 'bg-neg/10 text-neg'
              : isSaving
              ? 'bg-primary/10 text-primary'
              : 'bg-blue-500/10 text-blue-500'
          }`}
        >
          {isIncome && <ArrowDownLeft className="h-5 w-5" />}
          {isExpense && <ArrowUpRight className="h-5 w-5" />}
          {isTransfer && <ArrowLeftRight className="h-5 w-5" />}
          {isSaving && <PiggyBank className="h-5 w-5" />}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {isTransfer ? (
              <span className="font-semibold text-sm sm:text-base text-foreground flex items-center gap-1.5">
                <span>{transaction.walletName || t.common.wallet}</span>
                <span className="text-muted-foreground text-xs">➔</span>
                <span className="text-primary font-medium">{transaction.toWalletName || t.transactions.otherWallet}</span>
              </span>
            ) : isLoan ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm sm:text-base text-foreground truncate">
                  {loanOrSavingLabel(transaction, t)}
                </span>
                <Link to="/loans" className="inline-flex">
                  <Badge
                    variant="outline"
                    className="text-[11px] px-2 py-0 h-5 font-semibold border-primary/30 text-primary bg-primary/10 gap-1 hover:bg-primary/20 transition-colors"
                  >
                    <HandCoins className="h-3 w-3" />
                    {t.transactions.loanBadge}
                  </Badge>
                </Link>
              </div>
            ) : isSaving ? (
              <span className="font-semibold text-sm sm:text-base text-foreground truncate">
                {loanOrSavingLabel(transaction, t)}
              </span>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-sm sm:text-base text-foreground truncate">
                  {transaction.parentCategoryName && (
                    <span className="text-muted-foreground font-medium">{transaction.parentCategoryName} › </span>
                  )}
                  {transaction.categoryName || t.transactions.uncategorized}
                </span>
                {transaction.categoryShortLabel && (
                  <CategoryChip
                    label={transaction.categoryShortLabel}
                    color={transaction.categoryColor || 1}
                    size="sm"
                  />
                )}
              </div>
            )}

            {!isTransfer && transaction.walletName && (
              <Badge variant="outline" className="text-[11px] px-2 py-0 h-5 font-normal text-muted-foreground">
                {transaction.walletName}
              </Badge>
            )}
          </div>

          {showDate ? (
            <p className="text-xs text-muted-foreground truncate">
              {formatDateStr(transaction.occurredOn)}
              {!isLoan && !isSaving && transaction.note ? ` · ${transaction.note}` : ''}
            </p>
          ) : (
            !isLoan &&
            !isSaving &&
            transaction.note && <p className="text-xs text-muted-foreground truncate">{transaction.note}</p>
          )}
        </div>
      </div>

      {/* ডান পাশে টাকার পরিমাণ ও অ্যাকশন বাটনসমূহ */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="text-right">
          <Money
            amount={signedAmount(transaction.amount, txType)}
            showSign={!isTransfer}
            type={isIncome ? 'income' : isExpense ? 'expense' : 'neutral'}
            className={`text-sm sm:text-base font-bold font-mono tracking-tight ${
              isIncome ? 'text-pos' : isExpense ? 'text-neg' : 'text-foreground'
            }`}
          />
        </div>

        {!isLoan && (onEdit || canCopy || onDelete) && (
          <div className="flex items-center gap-1 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(transaction)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                title={t.common.editAction}
                aria-label={t.common.editAction}
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {canCopy && (
              <button
                type="button"
                onClick={() => onCopy!(transaction)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                title={t.transactions.copyAction}
                aria-label={t.transactions.copyAction}
              >
                <Copy className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(transaction)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                title={t.common.deleteAction}
                aria-label={t.common.deleteAction}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
