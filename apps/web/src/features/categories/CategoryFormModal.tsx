import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCategorySchema, type Category, type CreateCategoryInput, CATEGORY_COLORS } from '@hisab/shared';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useCategories, useCreateCategory, useUpdateCategory } from './hooks';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { localizeFieldError } from '@/lib/form-errors';
import { AlertCircle } from 'lucide-react';

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: 'income' | 'expense';
  /** Edit this category instead of creating a new one */
  categoryToEdit?: Category | null;
  /** New category: start as a sub-category of this main category */
  defaultParentId?: string | null;
}

const NO_CATEGORIES: Category[] = [];

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  onClose,
  defaultType = 'expense',
  categoryToEdit = null,
  defaultParentId = null,
}) => {
  const { t, language, formatNumber } = useLanguage();
  const { data: allCategories = NO_CATEGORIES } = useCategories();
  const createCategoryMutation = useCreateCategory();
  const updateCategoryMutation = useUpdateCategory();
  const [selectedColor, setSelectedColor] = useState<number>(1);
  const [parentId, setParentId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isEdit = !!categoryToEdit;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCategoryInput>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: '',
      type: defaultType,
      shortLabel: '',
      color: 1,
    },
  });

  const categoryType = watch('type');

  // Start from a clean (or the edited category's) form every time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (categoryToEdit) {
      reset({
        name: categoryToEdit.name,
        type: categoryToEdit.type,
        shortLabel: categoryToEdit.shortLabel,
        color: categoryToEdit.color,
      });
      setSelectedColor(categoryToEdit.color);
      setParentId(categoryToEdit.parentId ?? '');
    } else {
      const parent = defaultParentId ? allCategories.find((c) => c.id === defaultParentId) : undefined;
      const type = parent?.type ?? defaultType;
      reset({ name: '', type, shortLabel: '', color: parent?.color ?? 1 });
      setSelectedColor(parent?.color ?? 1);
      setParentId(parent?.id ?? '');
    }
    setErrorMsg(null);
    // allCategories is only read to preset the parent; don't reset the form when it refetches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultType, categoryToEdit, defaultParentId, reset]);

  // A category that has sub-categories can't itself become a sub-category
  const hasChildren = useMemo(
    () => !!categoryToEdit && allCategories.some((c) => c.parentId === categoryToEdit.id),
    [allCategories, categoryToEdit]
  );

  // Possible main categories: same type, top level, not the category itself
  const parentOptions = useMemo(
    () =>
      allCategories.filter(
        (c) => c.type === categoryType && !c.parentId && c.id !== categoryToEdit?.id
      ),
    [allCategories, categoryType, categoryToEdit]
  );

  // Switching income/expense clears a parent of the other type
  useEffect(() => {
    if (parentId && !parentOptions.some((p) => p.id === parentId)) setParentId('');
  }, [parentId, parentOptions]);

  const onSubmit = async (data: CreateCategoryInput) => {
    setErrorMsg(null);
    try {
      if (categoryToEdit) {
        await updateCategoryMutation.mutateAsync({
          id: categoryToEdit.id,
          data: {
            name: data.name,
            shortLabel: data.shortLabel,
            // A sub-category's colour follows its main category (set by the server)
            ...(parentId ? {} : { color: selectedColor }),
            ...(categoryToEdit.type !== data.type ? { type: data.type } : {}),
            parentId: parentId || null,
          },
        });
      } else {
        await createCategoryMutation.mutateAsync({
          ...data,
          color: selectedColor,
          parentId: parentId || null,
        });
      }
      reset();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || (isEdit ? t.categories.updateError : t.categories.createError));
    }
  };

  const isPending = createCategoryMutation.isPending || updateCategoryMutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? t.categories.editTitle : t.categories.formTitle}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 text-xs sm:text-sm font-medium rounded-xl bg-destructive/10 text-destructive border border-destructive/20">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Type selector (a sub-category always has its main category's type) */}
        <div className="space-y-1.5">
          <Label>{t.categories.typeLabel}</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={categoryType === 'expense' ? 'default' : 'outline'}
              className="w-full"
              disabled={!!parentId}
              onClick={() => setValue('type', 'expense')}
            >
              {t.categories.expenseType}
            </Button>
            <Button
              type="button"
              variant={categoryType === 'income' ? 'default' : 'outline'}
              className="w-full"
              disabled={!!parentId}
              onClick={() => setValue('type', 'income')}
            >
              {t.categories.incomeType}
            </Button>
          </div>
        </div>

        {/* Main category: makes this a sub-category */}
        <div className="space-y-1.5">
          <Label htmlFor="category-parent">{t.categories.parentLabel}</Label>
          <select
            id="category-parent"
            value={parentId}
            disabled={hasChildren}
            onChange={(e) => setParentId(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <option value="">{t.categories.parentNone}</option>
            {parentOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted-foreground">
            {hasChildren ? t.categories.parentLockedHasChildren : t.categories.parentHint}
          </p>
        </div>

        <Input
          label={t.categories.nameLabel}
          placeholder={t.categories.namePlaceholder}
          error={localizeFieldError(errors.name, t.categories.nameRequired, language)}
          {...register('name')}
          onChange={(e) => {
            register('name').onChange(e);
            const val = e.target.value.trim();
            if (val.length > 0 && !isEdit) {
              setValue('shortLabel', val.slice(0, 2));
            }
          }}
        />

        <Input
          label={t.categories.shortLabel}
          placeholder={t.categories.shortLabelPlaceholder}
          maxLength={4}
          error={localizeFieldError(errors.shortLabel, t.categories.shortLabelRequired, language)}
          {...register('shortLabel')}
        />

        {/* Color Palette (sub-categories use their main category's colour) */}
        {parentId ? (
          <p className="text-xs text-muted-foreground">{t.categories.inheritsColor}</p>
        ) : (
          <div className="space-y-2">
            <Label>{t.categories.colorLabel}</Label>
            <div className="flex flex-wrap gap-2 pt-1">
              {CATEGORY_COLORS.map((colorVal, idx) => {
                const colorNum = idx + 1;
                const isSelected = selectedColor === colorNum;
                return (
                  <button
                    key={colorNum}
                    type="button"
                    onClick={() => {
                      setSelectedColor(colorNum);
                      setValue('color', colorNum);
                    }}
                    className={`w-8 h-8 rounded-full transition-transform outline-none ${
                      isSelected ? 'ring-2 ring-foreground ring-offset-2 scale-110' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: colorVal }}
                    aria-label={interpolate(t.categories.colorAria, { n: formatNumber(colorNum) })}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" variant="default" isLoading={isSubmitting || isPending}>
            {isEdit ? t.common.saveChanges : t.common.saveNew}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
