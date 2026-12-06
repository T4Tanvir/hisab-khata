import React, { useEffect, useState } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, PASSWORD_MIN_LENGTH, type ChangePasswordInput } from '@hisab/shared';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { interpolate } from '@/i18n/interpolate';
import { localizeAuthError } from '@/lib/auth-errors';
import { authClient } from './auth-client';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMPTY: ChangePasswordInput = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Logged-in user changes their own password (needs the current one) */
export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const { t, formatNumber } = useLanguage();
  const [logoutOthers, setLogoutOthers] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  // Start clean every time it opens
  useEffect(() => {
    if (!isOpen) return;
    reset(EMPTY);
    setLogoutOthers(true);
    setServerError(null);
    setDone(false);
  }, [isOpen, reset]);

  const min = { min: formatNumber(PASSWORD_MIN_LENGTH) };
  // Messages come from the field and the kind of error, so both languages get our own text
  // (the shared schema's Bengali messages are only a fallback for other clients).
  const fieldError = (field: keyof ChangePasswordInput, error?: FieldError): string | undefined => {
    if (!error) return undefined;
    if (error.type === 'server') return error.message;
    if (field === 'currentPassword') return t.auth.passwordRequired;
    if (field === 'newPassword') {
      return error.type === 'custom' ? t.auth.samePassword : interpolate(t.auth.newPasswordMin, min);
    }
    return error.type === 'custom' ? t.auth.passwordMismatch : t.auth.passwordRequired;
  };

  const onSubmit = async (data: ChangePasswordInput) => {
    setServerError(null);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        revokeOtherSessions: logoutOthers,
      });
      if (error) {
        if (error.code === 'INVALID_PASSWORD') {
          setError('currentPassword', { type: 'server', message: t.auth.wrongCurrentPassword });
        } else if (error.code === 'PASSWORD_TOO_SHORT') {
          setError('newPassword', { type: 'server', message: interpolate(t.auth.newPasswordMin, min) });
        } else {
          setServerError(localizeAuthError(error, t, t.auth.changePasswordError));
        }
        return;
      }
      setDone(true);
    } catch {
      setServerError(t.auth.changePasswordError);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.auth.changePassword}>
      {done ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 text-sm font-medium rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{t.auth.passwordChanged}</span>
          </div>
          <div className="flex justify-end">
            <Button type="button" onClick={onClose}>
              {t.common.close}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div className="flex items-center gap-2 p-2.5 text-xs font-medium rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <Input
            id="current-password"
            label={t.auth.currentPassword}
            type="password"
            autoComplete="current-password"
            error={fieldError('currentPassword', errors.currentPassword)}
            {...register('currentPassword')}
          />
          <Input
            id="new-password"
            label={t.auth.newPassword}
            type="password"
            autoComplete="new-password"
            placeholder={interpolate(t.auth.newPasswordPlaceholder, min)}
            error={fieldError('newPassword', errors.newPassword)}
            {...register('newPassword')}
          />
          <Input
            id="confirm-password"
            label={t.auth.confirmPassword}
            type="password"
            autoComplete="new-password"
            error={fieldError('confirmPassword', errors.confirmPassword)}
            {...register('confirmPassword')}
          />

          <label className="flex items-start gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
              checked={logoutOthers}
              onChange={(e) => setLogoutOthers(e.target.checked)}
            />
            <span>
              <span className="font-medium text-foreground">{t.auth.logoutOthers}</span>
              <span className="block text-xs text-muted-foreground mt-0.5">{t.auth.logoutOthersHint}</span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              {t.common.cancel}
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {t.auth.changePassword}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
