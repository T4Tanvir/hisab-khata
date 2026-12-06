import { api } from '@/lib/api-client';
import type { CreateTemplateInput, TransactionTemplate, UpdateTemplateInput } from '@hisab/shared';

export async function getTemplates(): Promise<TransactionTemplate[]> {
  const res = await api.get<{ data: TransactionTemplate[] }>('/templates');
  return res.data;
}

export async function createTemplate(data: CreateTemplateInput): Promise<TransactionTemplate> {
  const res = await api.post<{ data: TransactionTemplate }>('/templates', data);
  return res.data;
}

export async function updateTemplate(id: string, data: UpdateTemplateInput): Promise<TransactionTemplate> {
  const res = await api.patch<{ data: TransactionTemplate }>(`/templates/${id}`, data);
  return res.data;
}

export async function deleteTemplate(id: string): Promise<void> {
  await api.delete(`/templates/${id}`);
}
