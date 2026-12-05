import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from './useLanguage';

/** What a hidden balance is shown as. */
export const MASKED_AMOUNT = '৳ ••••';

interface PrivacyContextType {
  /** True while balances are hidden */
  hidden: boolean;
  toggle: () => void;
  /** Returns `text`, or the mask while balances are hidden */
  maskIfHidden: (text: string) => string;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

/**
 * Hides wallet balances until the user taps "show". Deliberately kept only in
 * memory: every time the app opens, balances start hidden again.
 */
export const PrivacyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hidden, setHidden] = useState(true);
  const toggle = useCallback(() => setHidden((h) => !h), []);
  const maskIfHidden = useCallback((text: string) => (hidden ? MASKED_AMOUNT : text), [hidden]);
  const value = useMemo(() => ({ hidden, toggle, maskIfHidden }), [hidden, toggle, maskIfHidden]);
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
};

const FALLBACK: PrivacyContextType = { hidden: false, toggle: () => {}, maskIfHidden: (t) => t };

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
}

/** Eye button that shows / hides balances everywhere in the app. */
export const BalanceToggle: React.FC<BalanceToggleProps> = ({ className = '', variant = 'icon' }) => {
  const { hidden, toggle } = usePrivacy();
  const { t } = useLanguage();
  const label = hidden ? t.common.showBalances : t.common.hideBalances;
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
