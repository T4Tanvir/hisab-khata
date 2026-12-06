import React, { useEffect, useState } from 'react';
import { getDhakaDate, paisaToTaka, type TransactionTemplate } from '@hisab/shared';
import { ArrowLeftRight, CheckCircle2, AlertCircle, Settings2, Zap } from 'lucide-react';
import { Money } from '@/components/Money';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { localizeApiError } from '@/lib/api-errors';
import { useCreateTransaction, useDeleteTransaction } from '../transactions/hooks';
import {
  TransactionFormModal,
  prefillFromTemplate,
  type TransactionPrefill,
} from '../transactions/TransactionFormModal';
import type { BudgetAlert } from '../transactions/api';
import { useTemplates } from './hooks';
import { TemplateManageModal } from './TemplateManageModal';

interface QuickAddBarProps {
  /** A budget warning from an entry added here */
  onBudgetAlert?: (alert: BudgetAlert | null) => void;
}

type Banner =
  | { kind: 'added'; name: string; txId: string }
  | { kind: 'undone' }
  | { kind: 'error'; message: string };

/**
 * One-tap entry from saved templates. A template with an amount is added right away
 * (dated today) with an undo; one without an amount opens the form to ask for it.
 */
export const QuickAddBar: React.FC<QuickAddBarProps> = ({ onBudgetAlert }) => {
  const { t } = useLanguage();
  const { data: templates = [], isLoading } = useTemplates();
  const createTx = useCreateTransaction();
  const deleteTx = useDeleteTransaction();
  const [banner, setBanner] = useState<Banner | null>(null);
  const [formPrefill, setFormPrefill] = useState<TransactionPrefill | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  // The confirmation (and its undo) goes away after a few seconds
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  const addFromTemplate = async (tpl: TransactionTemplate) => {
    if (!tpl.amount) {
      setFormPrefill(prefillFromTemplate(tpl));
      return;
    }
    setBanner(null);
    try {
      const res = await createTx.mutateAsync({
        type: tpl.type,
        amount: paisaToTaka(tpl.amount),
        walletId: tpl.walletId,
        toWalletId: tpl.type === 'transfer' ? tpl.toWalletId : null,
        categoryId: tpl.type === 'transfer' ? null : tpl.categoryId,
        occurredOn: getDhakaDate(),
        note: tpl.note,
        fee: null,
      });
      setBanner({ kind: 'added', name: tpl.name, txId: res.data.id });
      onBudgetAlert?.(res.budgetAlert ?? null);
    } catch (err: any) {
      setBanner({ kind: 'error', message: localizeApiError(err, t, t.templates.addError) });
    }
  };

  const undo = async (txId: string) => {
    try {
      await deleteTx.mutateAsync(txId);
      setBanner({ kind: 'undone' });
    } catch (err: any) {
      setBanner({ kind: 'error', message: localizeApiError(err, t, t.transactions.deleteError) });
    }
  };

  if (isLoading) return null;

  return (
    <div className="rounded-2xl border bg-card/60 px-3 py-2.5 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1 shrink-0">
          <Zap className="h-3.5 w-3.5 text-primary" />
          {t.templates.quickAdd}
        </span>

        {templates.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">{t.templates.emptyHint}</p>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto flex-1 pb-0.5">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                disabled={createTx.isPending}
                onClick={() => addFromTemplate(tpl)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-border/60 bg-muted/30 hover:bg-accent transition-colors disabled:opacity-60"
              >
                {tpl.type === 'transfer' ? (
                  <ArrowLeftRight className="h-3 w-3 text-blue-500" />
                ) : (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: `var(--c${tpl.categoryColor || 1})` }}
                  />
                )}
                <span>{tpl.name}</span>
                {tpl.amount ? (
                  <Money amount={tpl.amount} className="font-semibold" />
                ) : (
                  <span className="text-muted-foreground">৳ …</span>
                )}
              </button>
            ))}
          </div>
        )}

        {templates.length > 0 && (
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            title={t.templates.manage}
            aria-label={t.templates.manage}
            className="ml-auto h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {banner && (
        <div
          role="status"
          className={`flex items-center gap-2 text-xs font-medium ${
            banner.kind === 'error' ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {banner.kind === 'error' ? <AlertCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          <span>
            {banner.kind === 'added'
              ? interpolate(t.templates.added, { name: banner.name })
              : banner.kind === 'undone'
                ? t.templates.undone
                : banner.message}
          </span>
          {banner.kind === 'added' && (
            <button
              type="button"
              onClick={() => undo(banner.txId)}
              disabled={deleteTx.isPending}
              className="underline underline-offset-2 text-foreground hover:text-primary"
            >
              {t.templates.undo}
            </button>
          )}
        </div>
      )}

      <TransactionFormModal
        isOpen={Boolean(formPrefill)}
        onClose={() => setFormPrefill(null)}
        prefill={formPrefill}
        onSuccess={(alert) => onBudgetAlert?.(alert ?? null)}
      />
      <TemplateManageModal isOpen={manageOpen} onClose={() => setManageOpen(false)} />
    </div>
  );
};
