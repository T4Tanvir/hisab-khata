import type {
  WalletType,
  TransactionType,
  CategoryType,
  RecurringFrequency,
  LoanDirection,
  LoanStatus,
} from './constants';

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  openingBalance: string; // paisa string for BigInt JSON safety
  currentBalance: string; // calculated dynamically in paisa
  archived: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: CategoryType;
  shortLabel: string;
  color: number;
  /** Main category id for a sub-category; null for a main category */
  parentId: string | null;
  archived: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: string; // paisa string
  walletId: string;
  walletName?: string;
  toWalletId?: string | null;
  toWalletName?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  categoryShortLabel?: string | null;
  categoryColor?: number | null;
  /** Set when the category is a sub-category: its main category */
  parentCategoryId?: string | null;
  parentCategoryName?: string | null;
  occurredOn: string; // YYYY-MM-DD
  note?: string | null;
  recurringRuleId?: string | null;
  goalId?: string | null;
  loanId?: string | null;
  /** For loan rows: the other person and the loan's direction (labels are built client-side) */
  loanPersonName?: string | null;
  loanDirection?: LoanDirection | null;
  /** For saving rows: the goal the money went to */
  goalName?: string | null;
  createdAt: string;
}

/** A saved preset for one-tap entry */
export interface TransactionTemplate {
  id: string;
  name: string;
  type: 'income' | 'expense' | 'transfer';
  /** Paisa string; null = ask for the amount when used */
  amount: string | null;
  walletId: string;
  walletName?: string | null;
  toWalletId: string | null;
  toWalletName?: string | null;
  categoryId: string | null;
  categoryName?: string | null;
  categoryColor?: number | null;
  note: string | null;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId: string;
  categoryName?: string;
  categoryShortLabel?: string;
  categoryColor?: number;
  month: string; // YYYY-MM
  amount: string; // paisa string limit
  spentAmount: string; // paisa string spent this month
  remainingAmount?: string; // paisa string remaining
  percentage: number;
  status?: 'ok' | 'warning' | 'exceeded';
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  targetAmount: string; // paisa string
  currentAmount: string; // calculated from transactions in paisa
  dueMonth?: string | null;
  note?: string | null;
  percentage: number;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  userId: string;
  type: 'income' | 'expense';
  amount: string; // paisa string
  walletId: string;
  walletName?: string;
  categoryId: string;
  categoryName?: string;
  frequency: RecurringFrequency;
  dayOfMonth: number;
  nextDueOn: string;
  active: boolean;
  note?: string | null;
}

export interface Loan {
  id: string;
  userId: string;
  direction: LoanDirection; // 'borrowed' (দেনা) | 'lent' (পাওনা)
  personName: string;
  personPhone?: string | null;
  principal: string; // paisa string
  totalPaid: string; // paisa string
  remaining: string; // paisa string
  percentage: number; // 0 - 100
  startedOn: string; // YYYY-MM-DD
  dueOn?: string | null; // YYYY-MM-DD
  note?: string | null;
  status: LoanStatus; // 'active' | 'settled'
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  transactions?: Transaction[];
}

export interface LoanSummary {
  totalBorrowedRemaining: string; // মোট দেনা (paisa string)
  totalLentRemaining: string; // মোট পাওনা (paisa string)
  activeBorrowedCount: number;
  activeLentCount: number;
}

export interface DashboardSummary {
  month: string;
  totalIncome: string; // paisa
  totalExpense: string; // paisa
  netSavings: string; // paisa
  totalBalance: string; // total across all wallets in paisa
  budgetSummary: {
    totalBudget: string;
    totalSpent: string;
    percentage: number;
    overBudgetCount: number;
  };
  categoryExpenses: Array<{
    categoryId: string;
    categoryName: string;
    categoryShortLabel: string;
    color: number;
    amount: string;
    percentage: number;
  }>;
  recentTransactions: Transaction[];
  upcomingBills: RecurringRule[];
}

export interface FinancialInsight {
  id: string;
  type: 'spike' | 'burn_rate' | 'savings_milestone' | 'bill_reminder' | 'top_expense';
  severity: 'info' | 'warning' | 'alert' | 'success';
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  metric?: string;
  /** English version of `metric` (the Bengali one may contain words) */
  metricEn?: string;
  categoryId?: string;
}

export interface HouseholdMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface HouseholdInvite {
  id: string;
  householdId: string;
  invitedEmail: string;
  code: string;
  status: 'pending' | 'accepted' | 'cancelled';
  createdAt: string;
}

export interface Household {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  members: HouseholdMember[];
  invites?: HouseholdInvite[];
}

/** One row of a wallet statement: a transaction with its effect on this wallet. */
export interface WalletStatementEntry {
  transaction: Transaction;
  /** Signed effect on this wallet in paisa (positive = money in) */
  delta: string;
  /** Wallet balance right after this transaction, in paisa */
  balanceAfter: string;
}

export interface WalletStatement {
  wallet: Wallet;
  /** Newest first */
  entries: WalletStatementEntry[];
  totalIn: string;
  totalOut: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}


// -----------------------------------------------------------------------------
// Reports overview (period report)
// -----------------------------------------------------------------------------

/** Money values are paisa strings. */
export interface ReportPeriodTotals {
  startMonth: string;
  endMonth: string;
  income: string;
  expense: string;
  savings: string;
  /** savings / income in %, or null when there was no income */
  savingsRate: number | null;
  /** average expense per complete month (the running current month is excluded when possible) */
  avgMonthlyExpense: string;
  avgMonthsCount: number;
}

export interface ReportMonth {
  month: string; // YYYY-MM
  income: string;
  expense: string;
  savings: string;
  savingsRate: number | null;
}

export interface ReportCategory {
  categoryId: string;
  name: string;
  shortLabel: string;
  color: number;
  total: string;
  /** share of the period's total expense, 0-100 */
  share: number;
  txCount: number;
  /** spending per month, aligned with ReportOverview.months */
  byMonth: string[];
  /** sum of monthly budgets set for this category in the period (null = no budget) */
  budget: string | null;
  /** spending in only those months that had a budget (for an honest comparison) */
  budgetSpent: string | null;
  /**
   * Breakdown of `total` by sub-category. Spending booked directly on the main
   * category appears as an entry whose categoryId equals the main category's id.
   * Empty when the category has no sub-category spending.
   */
  subcategories: Array<{ categoryId: string; name: string; total: string; txCount: number }>;
}

export interface ReportOverview {
  period: string;
  currentMonth: string;
  months: string[];
  totals: ReportPeriodTotals;
  previous: ReportPeriodTotals;
  monthly: ReportMonth[];
  categories: ReportCategory[];
  topExpenses: Transaction[];
}
