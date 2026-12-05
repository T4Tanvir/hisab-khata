import React from 'react';
import type { Wallet } from '@hisab/shared';
import { Money } from '@/components/Money';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Pencil,
  Trash2,
  Wallet as WalletIcon,
  Building2,
  Smartphone,
  CreditCard,
} from 'lucide-react';

interface WalletCardProps {
  wallet: Wallet;
  onDelete?: (id: string) => void;
  onEdit?: (wallet: Wallet) => void;
  /** Start a transfer from this wallet */
  onTransfer?: (wallet: Wallet) => void;
}

const actionBtn = 'text-muted-foreground p-1.5 rounded-md hover:bg-secondary/60 transition-colors';


const getWalletIcon = (type: string) => {
  switch (type) {
    case 'cash':
      return <WalletIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
    case 'bank':
      return <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
    case 'mobile':
      return <Smartphone className="h-5 w-5 text-pink-600 dark:text-pink-400" />;
    case 'card':
      return <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
    default:
      return <WalletIcon className="h-5 w-5 text-muted-foreground" />;
  }
};

export const WalletCard: React.FC<WalletCardProps> = ({ wallet, onDelete, onEdit, onTransfer }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const openStatement = () => navigate(`/accounts/${wallet.id}`);
  // Buttons inside the card must not also open the statement
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  const typeLabels: Record<string, string> = {
    cash: t.wallets.typeCash,
    bank: t.wallets.typeBank,
    mobile: t.wallets.typeMobile,
    card: t.wallets.typeCard,
  };
  const typeLabel = typeLabels[wallet.type] || t.wallets.typeOther;

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={openStatement}
      onKeyDown={(e) => {
        if (e.key === 'Enter') openStatement();
      }}
      title={t.statement.open}
      className="hover:border-primary/40 transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-secondary/70 flex items-center justify-center">
              {getWalletIcon(wallet.type)}
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {typeLabel}
              </p>
              <h3 className="text-lg font-bold font-display text-foreground leading-tight">
                {wallet.name}
              </h3>
            </div>
          </div>
          <div className="flex items-center -mr-1 -mt-1">
            {onTransfer && (
              <button onClick={stop(() => onTransfer(wallet))} title={t.wallets.transfer} className={`${actionBtn} hover:text-primary`}>
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            )}
            {onEdit && (
              <button onClick={stop(() => onEdit(wallet))} title={t.common.editAction} className={`${actionBtn} hover:text-primary`}>
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button onClick={stop(() => onDelete(wallet.id))} title={t.common.deleteAction} className={`${actionBtn} hover:text-destructive`}>
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div>
          <p className="text-2xl font-bold font-display text-foreground tracking-tight">
            <Money amount={wallet.currentBalance} sensitive />
          </p>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
          <span>{t.wallets.openingBalance}</span>
          <span className="font-semibold text-foreground">
            <Money amount={wallet.openingBalance} sensitive />
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
