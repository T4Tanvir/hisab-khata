import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useDefaultNameLocalizer } from '@/lib/default-names';
import { getWallets, getWalletStatement, createWallet, updateWallet, deleteWallet } from './api';
import type { CreateWalletInput, UpdateWalletInput } from '@hisab/shared';

export const WALLETS_QUERY_KEY = ['wallets'] as const;

// Wallet names are embedded in transaction rows and recurring rules
function invalidateWalletConsumers(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ['transactions'] });
  qc.invalidateQueries({ queryKey: ['recurring'] });
  qc.invalidateQueries({ queryKey: ['templates'] });
}

export function useWallets() {
  const localize = useDefaultNameLocalizer();
  return useQuery({
    select: localize,
    queryKey: WALLETS_QUERY_KEY,
    queryFn: getWallets,
  });
}

/** Lives under the wallets key, so anything that refreshes wallet balances refreshes statements too. */
export function useWalletStatement(walletId: string | undefined) {
  const localize = useDefaultNameLocalizer();
  return useQuery({
    select: localize,
    queryKey: [...WALLETS_QUERY_KEY, 'statement', walletId],
    queryFn: () => getWalletStatement(walletId!),
    enabled: !!walletId,
  });
}

export function useCreateWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateWalletInput) => createWallet(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: WALLETS_QUERY_KEY });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useUpdateWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWalletInput }) =>
      updateWallet(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: WALLETS_QUERY_KEY });
      qc.invalidateQueries({ queryKey: ['reports'] });
      invalidateWalletConsumers(qc);
    },
  });
}

export function useDeleteWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteWallet(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: WALLETS_QUERY_KEY });
      qc.invalidateQueries({ queryKey: ['reports'] });
      invalidateWalletConsumers(qc);
    },
  });
}
