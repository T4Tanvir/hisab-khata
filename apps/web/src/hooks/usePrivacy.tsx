import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from './useLanguage';

/** What a hidden amount is shown as. */
export const MASKED_AMOUNT = '৳ ••••';

interface PrivacyContextType {
  /** Global switch: true while every amount is hidden */
  hidden: boolean;
  toggle: () => void;
  /**
   * Separate lock for wallet balances (the small eye next to a total balance).
   * Independent of the global switch: a balance is shown only when both are open.
   */
  balanceHidden: boolean;
  toggleBalance: () => void;
  /** Returns `text`, or the mask while amounts are hidden */
  maskIfHidden: (text: string) => string;
  /** Returns `text`, or the mask while amounts or balances are hidden */
  maskBalanceIfHidden: (text: string) => string;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

/**
 * Hides money amounts until the user taps "show". Deliberately kept only in memory:
 * every time the app opens, everything starts hidden again, and it is hidden again
 * whenever the app goes to the background (tab switch, phone home button).
 */
export const PrivacyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hidden, setHidden] = useState(true);
  const [balanceHidden, setBalanceHidden] = useState(true);
  const toggle = useCallback(() => setHidden((h) => !h), []);
  const toggleBalance = useCallback(() => setBalanceHidden((h) => !h), []);

  useEffect(() => {
    const hideInBackground = () => {
      if (document.visibilityState === 'hidden') {
        setHidden(true);
        setBalanceHidden(true);
      }
    };
    document.addEventListener('visibilitychange', hideInBackground);
    return () => document.removeEventListener('visibilitychange', hideInBackground);
  }, []);

  const maskIfHidden = useCallback((text: string) => (hidden ? MASKED_AMOUNT : text), [hidden]);
  const maskBalanceIfHidden = useCallback(
    (text: string) => (hidden || balanceHidden ? MASKED_AMOUNT : text),
    [hidden, balanceHidden]
  );
  const value = useMemo(
    () => ({ hidden, toggle, balanceHidden, toggleBalance, maskIfHidden, maskBalanceIfHidden }),
    [hidden, toggle, balanceHidden, toggleBalance, maskIfHidden, maskBalanceIfHidden]
  );
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
};

const FALLBACK: PrivacyContextType = {
  hidden: false,
  toggle: () => {},
  balanceHidden: false,
  toggleBalance: () => {},
  maskIfHidden: (t) => t,
  maskBalanceIfHidden: (t) => t,
};

/** Outside a PrivacyProvider (e.g. tests) nothing is hidden. */
export function usePrivacy(): PrivacyContextType {
  return useContext(PrivacyContext) ?? FALLBACK;
}

interface BalanceToggleProps {
  className?: string;
  /**
   * icon: small eye button (page headers, mobile top bar)
   * block: full-width labelled button (the global switch in the sidebar)
   */
  variant?: 'icon' | 'block';
  /**
   * amounts: the global switch for every amount (default)
   * balance: the separate lock for wallet balances, next to a total balance
   */
  scope?: 'amounts' | 'balance';
}

/** Eye button: the global show / hide switch, or (scope="balance") the balance lock. */
export const BalanceToggle: React.FC<BalanceToggleProps> = ({ className = '', variant = 'icon', scope = 'amounts' }) => {
  const privacy = usePrivacy();
  const { t } = useLanguage();
  const isBalance = scope === 'balance';
  const hidden = isBalance ? privacy.balanceHidden : privacy.hidden;
  const toggle = isBalance ? privacy.toggleBalance : privacy.toggle;
  const label = isBalance
    ? hidden
      ? t.common.showBalances
      : t.common.hideBalances
    : hidden
      ? t.common.showAmounts
      : t.common.hideAmounts;
  const Icon = hidden ? Eye : EyeOff;

  if (variant === 'block') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={!hidden}
        className={`w-full h-9 inline-flex items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors ${
          hidden
            ? 'border-border/70 text-foreground hover:bg-accent/60'
            : 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15'
        } ${className}`.trim()}
      >
        <Icon className="h-4 w-4" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      aria-pressed={!hidden}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
        hidden ? 'text-muted-foreground hover:text-foreground hover:bg-secondary/60' : 'text-primary bg-primary/10'
      } ${className}`.trim()}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
};
