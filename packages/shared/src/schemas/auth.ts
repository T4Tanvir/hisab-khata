import { z } from 'zod';

/** Server-side minimum (Better Auth's minPasswordLength is set from this) */
export const PASSWORD_MIN_LENGTH = 8;
/** Better Auth's default maximum */
export const PASSWORD_MAX_LENGTH = 128;

export const signupSchema = z.object({
  name: z.string().min(2, 'নাম কমপক্ষে ২ অক্ষরের হতে হবে').max(100),
  email: z.string().email('সঠিক ইমেইল এড্রেস লিখুন'),
  password: z.string().min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'),
});

export const loginSchema = z.object({
  email: z.string().email('সঠিক ইমেইল এড্রেস লিখুন'),
  password: z.string().min(1, 'পাসওয়ার্ড লিখুন'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'বর্তমান পাসওয়ার্ড লিখুন'),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `নতুন পাসওয়ার্ড কমপক্ষে ${PASSWORD_MIN_LENGTH} অক্ষরের হতে হবে`)
      .max(PASSWORD_MAX_LENGTH, `পাসওয়ার্ড ${PASSWORD_MAX_LENGTH} অক্ষরের মধ্যে রাখুন`),
    confirmPassword: z.string().min(1, 'নতুন পাসওয়ার্ডটি আবার লিখুন'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'দুটি পাসওয়ার্ড মেলেনি',
    path: ['confirmPassword'],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: 'নতুন পাসওয়ার্ড আগেরটির থেকে আলাদা হতে হবে',
    path: ['newPassword'],
  });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

