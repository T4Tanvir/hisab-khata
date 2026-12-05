export const WALLET_TYPES = ['cash', 'bank', 'mobile', 'card'] as const;
export type WalletType = (typeof WALLET_TYPES)[number];

/**
 * - income / expense / transfer: entered by the user directly
 * - loan_in / loan_out: created only through the loans module
 * - saving: money moved from a wallet into a savings goal (an outflow, but NOT an expense)
 */
export const TRANSACTION_TYPES = ['income', 'expense', 'transfer', 'loan_in', 'loan_out', 'saving'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/** Types a user may create through the general transaction form / endpoint. */
export const GENERAL_TRANSACTION_TYPES = ['income', 'expense', 'transfer'] as const;
export type GeneralTransactionType = (typeof GENERAL_TRANSACTION_TYPES)[number];

export const LOAN_DIRECTIONS = ['borrowed', 'lent'] as const;
export type LoanDirection = (typeof LOAN_DIRECTIONS)[number];

export const LOAN_STATUSES = ['active', 'settled'] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const CATEGORY_TYPES = ['income', 'expense'] as const;
export type CategoryType = (typeof CATEGORY_TYPES)[number];

export const RECURRING_FREQUENCIES = ['monthly', 'weekly'] as const;
export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export const CATEGORY_COLORS = [
  'var(--cat-1, #e05d44)',
  'var(--cat-2, #d97736)',
  'var(--cat-3, #c99326)',
  'var(--cat-4, #3a9e68)',
  'var(--cat-5, #2f9490)',
  'var(--cat-6, #3b7bb5)',
  'var(--cat-7, #6b63b5)',
  'var(--cat-8, #b0528e)',
  'var(--cat-9, #70757a)',
] as const;

export interface DefaultCategoryChild {
  name: string;
  shortLabel: string;
}

export interface DefaultCategoryParent {
  name: string;
  shortLabel: string;
  color: number;
  type: CategoryType;
  children: readonly DefaultCategoryChild[];
}

/**
 * Default categories seeded for every user: main categories with optional
 * sub-categories (two levels). Sub-categories take their parent's type and colour.
 * Names are stored as user data, so English display names live in
 * apps/web/src/lib/default-names.ts.
 */
export const DEFAULT_CATEGORY_TREE: readonly DefaultCategoryParent[] = [
  // ---- expense ----
  {
    name: 'খাবার', shortLabel: 'খা', color: 1, type: 'expense',
    children: [
      { name: 'বাজার ও মুদি', shortLabel: 'বা' },
      { name: 'বাইরে খাওয়া', shortLabel: 'বাই' },
      { name: 'নাস্তা ও ফল', shortLabel: 'না' },
    ],
  },
  {
    name: 'বাসা ও বিল', shortLabel: 'বাস', color: 2, type: 'expense',
    children: [
      { name: 'বাসা ভাড়া', shortLabel: 'ভা' },
      { name: 'বিদ্যুৎ বিল', shortLabel: 'বি' },
      { name: 'গ্যাস ও পানি', shortLabel: 'গ্যা' },
      { name: 'ইন্টারনেট ও মোবাইল', shortLabel: 'ই' },
      { name: 'ঘরের জিনিস ও আসবাব', shortLabel: 'ঘ' },
    ],
  },
  {
    name: 'যাতায়াত ও পরিবহন', shortLabel: 'যা', color: 3, type: 'expense',
    children: [
      { name: 'অফিস যাতায়াত', shortLabel: 'অফি' },
      { name: 'রিকশা ও সিএনজি', shortLabel: 'রি' },
      { name: 'ভ্রমণ ও বাড়ি যাওয়া', shortLabel: 'ভ্র' },
    ],
  },
  {
    name: 'স্বাস্থ্য ও চিকিৎসা', shortLabel: 'স্বা', color: 4, type: 'expense',
    children: [
      { name: 'ওষুধ', shortLabel: 'ও' },
      { name: 'ডাক্তার', shortLabel: 'ডা' },
      { name: 'চশমা ও টেস্ট', shortLabel: 'চ' },
    ],
  },
  {
    name: 'কেনাকাটা', shortLabel: 'কে', color: 5, type: 'expense',
    children: [
      { name: 'পোশাক', shortLabel: 'পো' },
      { name: 'ব্যক্তিগত যত্ন', shortLabel: 'ব্য' },
      { name: 'ইলেকট্রনিক্স', shortLabel: 'ইলে' },
    ],
  },
  {
    name: 'বিনোদন', shortLabel: 'বি', color: 6, type: 'expense',
    children: [
      { name: 'সাবস্ক্রিপশন', shortLabel: 'সা' },
      { name: 'বেড়ানো ও আড্ডা', shortLabel: 'বে' },
    ],
  },
  {
    name: 'শিক্ষা', shortLabel: 'শি', color: 7, type: 'expense',
    children: [
      { name: 'বই ও খাতা', shortLabel: 'বই' },
      { name: 'কোর্স ও টিউশন ফি', shortLabel: 'কো' },
    ],
  },
  {
    name: 'পরিবার', shortLabel: 'প', color: 8, type: 'expense',
    children: [
      { name: 'বাবা-মাকে দেওয়া', shortLabel: 'বাবা' },
      { name: 'সন্তান', shortLabel: 'স' },
      { name: 'পরিবারের অন্যান্য', shortLabel: 'পঅ' },
    ],
  },
  {
    name: 'ফি ও চার্জ', shortLabel: 'ফি', color: 9, type: 'expense',
    children: [
      { name: 'bKash ও ব্যাংক চার্জ', shortLabel: 'চা' },
      { name: 'আবেদন ফি', shortLabel: 'আ' },
    ],
  },
  {
    name: 'দান ও সামাজিকতা', shortLabel: 'দা', color: 3, type: 'expense',
    children: [
      { name: 'যাকাত ও দান', shortLabel: 'যাক' },
      { name: 'উপহার', shortLabel: 'উ' },
    ],
  },
  { name: 'অন্যান্য খরচ', shortLabel: 'অ', color: 9, type: 'expense', children: [] },
  // ---- income ----
  {
    name: 'বেতন', shortLabel: 'বে', color: 4, type: 'income',
    children: [{ name: 'বোনাস', shortLabel: 'বো' }],
  },
  { name: 'ব্যবসা', shortLabel: 'ব্য', color: 5, type: 'income', children: [] },
  { name: 'ফ্রিল্যান্সিং', shortLabel: 'ফ্রি', color: 6, type: 'income', children: [] },
  { name: 'ভাড়া আয়', shortLabel: 'ভাআ', color: 2, type: 'income', children: [] },
  { name: 'বিনিয়োগ ও মুনাফা', shortLabel: 'বিনি', color: 6, type: 'income', children: [] },
  { name: 'টিউশনি', shortLabel: 'টি', color: 7, type: 'income', children: [] },
  { name: 'উপহার / অন্যান্য', shortLabel: 'উপ', color: 7, type: 'income', children: [] },
];

/**
 * Seeded default names that were renamed when sub-categories were introduced.
 * The backfill renames a user's category only while it still has the exact old name.
 */
export const LEGACY_DEFAULT_RENAMES: Readonly<Record<string, string>> = {
  'খাবার ও মুদি': 'খাবার',
  'বাড়ি ভাড়া ও বিল': 'বাসা ও বিল',
};

/** Where an automatic transfer fee is booked: [main category, sub-category]. */
export const TRANSFER_FEE_CATEGORY = { parent: 'ফি ও চার্জ', child: 'bKash ও ব্যাংক চার্জ' } as const;

