import React from 'react';
import { formatMoney, type FormatMoneyOptions } from '@hisab/shared';
import { useLanguage } from '../hooks/useLanguage';
import { usePrivacy, MASKED_AMOUNT } from '../hooks/usePrivacy';

interface MoneyProps extends FormatMoneyOptions {
  amount: bigint | number | string;
  className?: string;
  type?: 'income' | 'expense' | 'neutral';
  /** A balance: shown as "৳ ••••" while the user has balances hidden */
  sensitive?: boolean;
}

export const Money: React.FC<MoneyProps> = ({
  amount,
  className = '',
  type = 'neutral',
  showSymbol = true,
  showSign = false,
  bengaliDigits,
  sensitive = false,
}) => {
  const { hidden } = usePrivacy();
  let isBn = true;
  try {
    const lang = useLanguage();
    isBn = lang.language === 'bn';
  } catch {
    // fallback if used outside LanguageProvider
    isBn = true;
  }

  const useBengali = bengaliDigits !== undefined ? bengaliDigits : isBn;
  const formatted =
    sensitive && hidden ? MASKED_AMOUNT : formatMoney(amount, { showSymbol, showSign, bengaliDigits: useBengali });
  const colorClass =
    type === 'income' ? 'text-pos' : type === 'expense' ? 'text-neg' : '';

  return <span className={`money-text ${colorClass} ${className}`.trim()}>{formatted}</span>;
};

