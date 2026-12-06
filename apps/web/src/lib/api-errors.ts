import type { TranslationSchema } from '@/i18n/translations';

/** Server error codes that have their own text in the app's language */
const CODE_KEYS = {
  WALLET_HAS_ENTRIES: 'walletHasEntries',
  CATEGORY_HAS_ENTRIES: 'categoryHasEntries',
  CATEGORY_HAS_CHILDREN: 'categoryHasChildren',
  TRANSACTION_HAS_LINKED_ENTRIES: 'transferHasFee',
  GOAL_HAS_CONTRIBUTIONS: 'goalHasContributions',
} as const;

/**
 * The message to show for a failed request: our own bn/en text for known codes
 * (e.g. "delete the children first"), otherwise the server's message.
 */
export function localizeApiError(err: unknown, t: TranslationSchema, fallback?: string): string {
  const code = (err as any)?.data?.error?.code as keyof typeof CODE_KEYS | undefined;
  if (code && code in CODE_KEYS) return t.deleteBlock[CODE_KEYS[code]];
  return (err as any)?.message || fallback || t.common.error;
}
