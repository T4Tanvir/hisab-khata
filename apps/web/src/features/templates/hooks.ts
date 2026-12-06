import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTemplateInput, UpdateTemplateInput } from '@hisab/shared';
import { useDefaultNameLocalizer } from '@/lib/default-names';
import { createTemplate, deleteTemplate, getTemplates, updateTemplate } from './api';

export const TEMPLATES_QUERY_KEY = ['templates'] as const;

export function useTemplates() {
  const localize = useDefaultNameLocalizer();
  return useQuery({ select: localize, queryKey: TEMPLATES_QUERY_KEY, queryFn: getTemplates });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTemplateInput) => createTemplate(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY }),
  });
}

export function useUpdateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTemplateInput }) => updateTemplate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTemplate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY }),
  });
}
