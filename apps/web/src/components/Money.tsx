import React from 'react';
import { formatMoney, type FormatMoneyOptions } from '@hisab/shared';
import { useLanguage } from '../hooks/useLanguage';
import { usePrivacy, MASKED_AMOUNT } from '../hooks/usePrivacy';

interface MoneyProps extends FormatMoneyOptions {
  amount: bigint | number | string;
  className?: string;
  type?: 'income' | 'expense' | 'neutral';
  /** A wallet balance: also hidden by the separate balance lock (the eye next to a total balance) */
  balance?: boolean;
}

export const Money: React.FC<MoneyProps> = ({
  amount,
  className = '',
  type = 'neutral',
  showSymbol = true,
  showSign = false,
  bengaliDigits,
  balance = false,
}) => {
  const { hidden, balanceHidden } = usePrivacy();
  let isBn = true;
  try {
    const lang = useLanguage();
    isBn = lang.language === 'bn';
  } catch {
    // fallback if used outside LanguageProvider
    isBn = true;
  }

  const useBengali = bengaliDigits !== undefined ? bengaliDigits : isBn;
  // Every amount is masked by the global switch; balances also by their own lock
  const masked = hidden || (balance && balanceHidden);
  const formatted = masked ? MASKED_AMOUNT : formatMoney(amount, { showSymbol, showSign, bengaliDigits: useBengali });
  const colorClass =
    type === 'income' ? 'text-pos' : type === 'expense' ? 'text-neg' : '';

  return <span className={`money-text ${colorClass} ${className}`.trim()}>{formatted}</span>;
};

