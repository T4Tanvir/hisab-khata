import React, { useEffect, useState } from 'react';
import { paisaToTaka, type TransactionTemplate } from '@hisab/shared';
import { AlertCircle, ArrowLeftRight, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { useDeleteTemplate, useTemplates, useUpdateTemplate } from './hooks';

interface TemplateManageModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** One template: rename, change (or clear) the amount, or delete */
const TemplateRow: React.FC<{ tpl: TransactionTemplate }> = ({ tpl }) => {
  const { t } = useLanguage();
  const update = useUpdateTemplate();
  const remove = useDeleteTemplate();
  const initialAmount = tpl.amount ? String(paisaToTaka(tpl.amount)) : '';
  const [name, setName] = useState(tpl.name);
  const [amount, setAmount] = useState(initialAmount);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(tpl.name);
    setAmount(tpl.amount ? String(paisaToTaka(tpl.amount)) : '');
  }, [tpl.name, tpl.amount]);

  const dirty = name.trim() !== tpl.name || amount !== initialAmount;
  const subtitle =
    tpl.type === 'transfer'
      ? `${tpl.walletName ?? ''} → ${tpl.toWalletName ?? ''}`
      : `${tpl.categoryName ?? ''} · ${tpl.walletName ?? ''}`;

  const save = async () => {
    setError(null);
    try {
      await update.mutateAsync({ id: tpl.id, data: { name: name.trim(), amount: amount === '' ? null : Number(amount) } });
    } catch (err: any) {
      setError(err?.message || t.templates.saveError);
    }
  };

  const del = async () => {
    setError(null);
    try {
      await remove.mutateAsync(tpl.id);
    } catch (err: any) {
      setError(err?.message || t.common.error);
    }
  };

  return (
    <div className="p-3 rounded-xl border bg-card/60 space-y-2">
      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
        {tpl.type === 'transfer' ? (
          <ArrowLeftRight className="h-3 w-3 text-blue-500 shrink-0" />
        ) : (
          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: `var(--c${tpl.categoryColor || 1})` }} />
        )}
        <span className="truncate">{subtitle}</span>
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-label={t.templates.nameLabel}
          className="h-9 text-sm flex-1"
        />
        <Input
          type="number"
          step="any"
          min="0"
          value={amount}
          placeholder={t.templates.askAmount}
          onChange={(e) => setAmount(e.target.value)}
          aria-label={t.templates.amountOptional}
          title={t.templates.amountOptional}
          className="h-9 text-sm sm:w-44 font-mono"
        />
        <div className="flex gap-1.5">
          {dirty && (
            <Button type="button" size="sm" onClick={save} disabled={!name.trim()} isLoading={update.isPending}>
              {t.common.saveChanges}
            </Button>
          )}
          <button
            type="button"
            onClick={del}
            disabled={remove.isPending}
            title={t.common.deleteAction}
            aria-label={t.common.deleteAction}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
};

/** List of quick-add templates with rename / amount / delete */
export const TemplateManageModal: React.FC<TemplateManageModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  const { data: templates = [] } = useTemplates();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.templates.manageTitle}>
      <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
        {templates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">{t.templates.none}</p>
        ) : (
          templates.map((tpl) => <TemplateRow key={tpl.id} tpl={tpl} />)
        )}
        <p className="text-[11px] text-muted-foreground">{t.templates.amountOptional}</p>
      </div>
    </Modal>
  );
};
