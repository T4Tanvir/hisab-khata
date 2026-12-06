import { z } from 'zod';
import { GENERAL_TRANSACTION_TYPES } from '../constants';
import { amountSchema } from './common';

/** Blank / NaN amount from a form → null (the template then asks for the amount on use) */
const optionalAmount = z.preprocess(
  (v) => (v === '' || v === undefined || (typeof v === 'number' && Number.isNaN(v)) ? null : v),
  amountSchema.nullable().optional()
);

const templateFields = {
  name: z.string().trim().min(1, 'টেমপ্লেটের নাম দিন').max(40, 'নাম ৪০ অক্ষরের মধ্যে রাখুন'),
  type: z.enum(GENERAL_TRANSACTION_TYPES),
  amount: optionalAmount,
  walletId: z.string().min(1, 'ওয়ালেট নির্বাচন করুন'),
  toWalletId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  note: z.string().max(255).optional().nullable(),
};

export const createTemplateSchema = z
  .object(templateFields)
  .refine((d) => d.type !== 'transfer' || (!!d.toWalletId && d.toWalletId !== d.walletId), {
    message: 'ট্রান্সফারের ক্ষেত্রে ভিন্ন একটি গ্রহণকারী ওয়ালেট প্রয়োজন',
    path: ['toWalletId'],
  })
  .refine((d) => d.type === 'transfer' || !!d.categoryId, {
    message: 'ক্যাটাগরি নির্বাচন করুন',
    path: ['categoryId'],
  });

/** Rename a template or change its amount (other fields: save a new template) */
export const updateTemplateSchema = z.object({
  name: templateFields.name.optional(),
  amount: optionalAmount,
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
