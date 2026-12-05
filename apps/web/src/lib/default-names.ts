import { useCallback } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

/**
 * New accounts are seeded with Bengali category / wallet names (see
 * DEFAULT_EXPENSE_CATEGORIES etc. in @hisab/shared). Those are stored as user
 * data, so in English mode they would stay Bengali. While a name is still
 * exactly the seeded default, show its English equivalent instead.
 * Anything the user typed or renamed is shown as-is.
 */
const DEFAULTS: Record<string, { name: string; short?: string }> = {
  // expense categories
  'খাবার ও মুদি': { name: 'Food & Groceries', short: 'FG' },
  'বাড়ি ভাড়া ও বিল': { name: 'Rent & Bills', short: 'RB' },
  'যাতায়াত ও পরিবহন': { name: 'Transport', short: 'TR' },
  'স্বাস্থ্য ও চিকিৎসা': { name: 'Health & Medical', short: 'HM' },
  'কেনাকাটা': { name: 'Shopping', short: 'SH' },
  'বিনোদন': { name: 'Entertainment', short: 'EN' },
  'শিক্ষা': { name: 'Education', short: 'ED' },
  'অন্যান্য খরচ': { name: 'Other Expenses', short: 'OT' },
  // income categories
  'বেতন': { name: 'Salary', short: 'SA' },
  'ব্যবসা': { name: 'Business', short: 'BU' },
  'ফ্রিল্যান্সিং': { name: 'Freelancing', short: 'FR' },
  'উপহার / অন্যান্য': { name: 'Gifts / Other', short: 'GI' },
  // main categories added with sub-categories (and the renamed legacy defaults)
  'খাবার': { name: 'Food', short: 'FO' },
  'বাসা ও বিল': { name: 'Home & Bills', short: 'HB' },
  'পরিবার': { name: 'Family', short: 'FA' },
  'ফি ও চার্জ': { name: 'Fees & Charges', short: 'FC' },
  'দান ও সামাজিকতা': { name: 'Charity & Social', short: 'CS' },
  'ভাড়া আয়': { name: 'Rental Income', short: 'RI' },
  'বিনিয়োগ ও মুনাফা': { name: 'Investment & Profit', short: 'IP' },
  'টিউশনি': { name: 'Tuition', short: 'TU' },
  // sub-categories
  'বাজার ও মুদি': { name: 'Groceries', short: 'GR' },
  'বাইরে খাওয়া': { name: 'Eating Out', short: 'EO' },
  'নাস্তা ও ফল': { name: 'Snacks & Fruit', short: 'SF' },
  'বাসা ভাড়া': { name: 'Rent', short: 'RE' },
  'বিদ্যুৎ বিল': { name: 'Electricity', short: 'EL' },
  'গ্যাস ও পানি': { name: 'Gas & Water', short: 'GW' },
  'ইন্টারনেট ও মোবাইল': { name: 'Internet & Mobile', short: 'IM' },
  'ঘরের জিনিস ও আসবাব': { name: 'Household & Furniture', short: 'HF' },
  'অফিস যাতায়াত': { name: 'Office Commute', short: 'OC' },
  'রিকশা ও সিএনজি': { name: 'Rickshaw & CNG', short: 'RC' },
  'ভ্রমণ ও বাড়ি যাওয়া': { name: 'Travel & Trips Home', short: 'TT' },
  'ওষুধ': { name: 'Medicine', short: 'ME' },
  'ডাক্তার': { name: 'Doctor', short: 'DR' },
  'চশমা ও টেস্ট': { name: 'Glasses & Tests', short: 'GT' },
  'পোশাক': { name: 'Clothing', short: 'CL' },
  'ব্যক্তিগত যত্ন': { name: 'Personal Care', short: 'PC' },
  'ইলেকট্রনিক্স': { name: 'Electronics', short: 'EL' },
  'সাবস্ক্রিপশন': { name: 'Subscriptions', short: 'SU' },
  'বেড়ানো ও আড্ডা': { name: 'Outings', short: 'OU' },
  'বই ও খাতা': { name: 'Books', short: 'BK' },
  'কোর্স ও টিউশন ফি': { name: 'Courses & Fees', short: 'CF' },
  'বাবা-মাকে দেওয়া': { name: 'Parents', short: 'PA' },
  'সন্তান': { name: 'Kids', short: 'KI' },
  'পরিবারের অন্যান্য': { name: 'Other Family', short: 'OF' },
  'bKash ও ব্যাংক চার্জ': { name: 'bKash & Bank Charges', short: 'BC' },
  'আবেদন ফি': { name: 'Application Fees', short: 'AF' },
  'যাকাত ও দান': { name: 'Zakat & Charity', short: 'ZC' },
  'উপহার': { name: 'Gifts', short: 'GI' },
  'বোনাস': { name: 'Bonus', short: 'BO' },
  // default wallet
  'নগদ': { name: 'Cash' },
};

// Bengali text can be stored in different Unicode forms (e.g. য় vs য + ়): compare NFC.
const LOOKUP = new Map(Object.entries(DEFAULTS).map(([bn, en]) => [bn.normalize('NFC'), en]));

const lookup = (value: unknown) =>
  typeof value === 'string' ? LOOKUP.get(value.normalize('NFC')) : undefined;

/** [name field, matching short-label field] pairs that may hold a seeded default. */
const NAME_FIELDS: Array<[string, string[]]> = [
  ['name', ['shortLabel']],
  // report rows pair categoryName with `shortLabel`, transactions with `categoryShortLabel`
  ['categoryName', ['categoryShortLabel', 'shortLabel']],
  ['parentCategoryName', []],
  ['walletName', []],
  ['toWalletName', []],
];

/** Returns `data` with seeded default names replaced by English (new objects only where changed). */
export function localizeDefaultNames<T>(data: T): T {
  if (Array.isArray(data)) {
    let changed = false;
    const out = data.map((item) => {
      const next = localizeDefaultNames(item);
      if (next !== item) changed = true;
      return next;
    });
    return (changed ? out : data) as T;
  }
  if (data === null || typeof data !== 'object' || Object.getPrototypeOf(data) !== Object.prototype) {
    return data;
  }

  const src = data as Record<string, unknown>;
  let copy: Record<string, unknown> | null = null;
  const set = (key: string, value: unknown) => {
    copy ??= { ...src };
    copy[key] = value;
  };

  for (const [nameKey, shortKeys] of NAME_FIELDS) {
    const hit = lookup(src[nameKey]);
    if (!hit) continue;
    set(nameKey, hit.name);
    for (const shortKey of shortKeys) {
      if (hit.short && typeof src[shortKey] === 'string') set(shortKey, hit.short);
    }
  }

  for (const [key, value] of Object.entries(src)) {
    if (value && typeof value === 'object') {
      const next = localizeDefaultNames(value);
      if (next !== value) set(key, next);
    }
  }

  return (copy ?? data) as T;
}

/**
 * `select` function for useQuery: in English mode, show seeded default names in
 * English; in Bengali mode, data is returned untouched.
 */
export function useDefaultNameLocalizer() {
  const { language } = useLanguage();
  return useCallback(
    <T,>(data: T): T => (language === 'en' ? localizeDefaultNames(data) : data),
    [language]
  );
}

/** Replaces seeded default Bengali names that appear inside a sentence (e.g. server-written insight text). */
export function localizeDefaultNamesInText(text: string): string {
  let out = text.normalize('NFC');
  // Longest names first so "অন্যান্য খরচ" wins over shorter overlaps
  const entries = [...LOOKUP.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const [bn, en] of entries) out = out.split(bn).join(en.name);
  return out;
}
