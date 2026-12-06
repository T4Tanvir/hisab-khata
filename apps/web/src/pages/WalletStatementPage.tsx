import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Transaction } from '@hisab/shared';
import { useWallets, useWalletStatement } from '@/features/wallets';
import { TransactionFormModal, TransactionRow } from '@/features/transactions';
import { Money } from '@/components/Money';
import { BalanceToggle } from '@/hooks/usePrivacy';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpRight, FileText } from 'lucide-react';

const EDITABLE_TYPES = ['income', 'expense', 'transfer', 'saving'];

/** Bank-statement style history of one wallet, with the balance after every transaction. */
export const WalletStatementPage: React.FC = () => {
  const { walletId } = useParams<{ walletId: string }>();
  const { t, formatNumber } = useLanguage();
  const { data: statement, isLoading, isError } = useWalletStatement(walletId);
  const { data: wallets = [] } = useWallets();
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);

  const typeLabels: Record<string, string> = {
    cash: t.wallets.typeCash,
    bank: t.wallets.typeBank,
    mobile: t.wallets.typeMobile,
    card: t.wallets.typeCard,
  };

  const backLink = (
    <Link
      to="/accounts"
      className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      {t.statement.back}
    </Link>
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {backLink}
        <p className="py-12 text-center text-muted-foreground">{t.common.loading}</p>
      </div>
    );
  }

  if (isError || !statement) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {backLink}
        <Card className="py-12 text-center">
          <CardContent>
            <p className="text-sm text-muted-foreground">{t.statement.notFound}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { wallet, entries } = statement;
  const canTransfer = !wallet.archived && wallets.length >= 2;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {backLink}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.statement.title} · {typeLabels[wallet.type] ?? t.wallets.typeOther}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground">{wallet.name}</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1 flex-wrap">
            {t.statement.currentBalance}
            <span className="font-bold text-foreground text-lg">
              <Money amount={wallet.currentBalance} balance />
            </span>
            <BalanceToggle scope="balance" className="h-7 w-7" />
          </p>
        </div>
        {canTransfer && (
          <Button size="sm" className="gap-1.5 self-start sm:self-auto" onClick={() => setIsTransferOpen(true)}>
            <ArrowLeftRight className="h-4 w-4" />
            {t.wallets.transfer}
          </Button>
        )}
      </div>

      {/* In / out summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t.statement.totalIn}</p>
              <p className="text-lg font-bold font-mono text-pos">
                <Money amount={statement.totalIn} />
              </p>
            </div>
            <ArrowDownLeft className="h-5 w-5 text-pos" />
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t.statement.totalOut}</p>
              <p className="text-lg font-bold font-mono text-neg">
                <Money amount={statement.totalOut} />
              </p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-neg" />
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.wallets.openingBalance}
            </p>
            <p className="text-lg font-bold font-mono text-foreground">
              <Money amount={wallet.openingBalance} balance />
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Entries */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">
          {interpolate(t.statement.entryCount, { count: formatNumber(entries.length) })}
        </p>
        {entries.length === 0 ? (
          <Card className="py-12 text-center">
            <CardContent className="space-y-2">
              <FileText className="h-6 w-6 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t.statement.empty}</p>
            </CardContent>
          </Card>
        ) : (
          entries.map(({ transaction, delta, balanceAfter }) => {
            const isIn = BigInt(delta) > 0n;
            return (
              <div key={transaction.id} className="space-y-1">
                <TransactionRow
                  transaction={transaction}
                  onEdit={EDITABLE_TYPES.includes(transaction.type) ? setTxToEdit : undefined}
                />
                <div className="flex items-center justify-end gap-3 px-3 text-[11px] text-muted-foreground">
                  <span>
                    {t.statement.effect}{' '}
                    <Money
                      amount={delta}
                      showSign
                      type={isIn ? 'income' : 'expense'}
                      className="font-semibold"
                    />
                  </span>
                  <span>
                    {t.statement.balanceAfter}{' '}
                    <Money amount={balanceAfter} balance className="font-semibold text-foreground" />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <TransactionFormModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        defaultType="transfer"
        defaultWalletId={wallet.id}
      />
      <TransactionFormModal
        isOpen={Boolean(txToEdit)}
        onClose={() => setTxToEdit(null)}
        transactionToEdit={txToEdit}
      />
    </div>
  );
};
