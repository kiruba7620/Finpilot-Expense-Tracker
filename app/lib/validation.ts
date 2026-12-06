import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase(),
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(72),
});

export const transactionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  type: z.enum(["income", "expense"]),
  amountPaise: z.number().int().positive().max(100_000_000_000),
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category"),
  date: z.string().datetime(),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currency: z.enum(["INR"]).optional(),
  monthlySalaryPaise: z.number().int().nonnegative().max(100_000_000_000).optional(),
  salaryCreditDay: z.number().int().min(1).max(31).optional(),
});

export const emiSchema = z.object({
  title: z.string().trim().min(1).max(120),
  loanType: z.string().trim().min(1).max(80),
  monthlyAmountPaise: z.number().int().positive().max(100_000_000_000),
  totalLoanAmountPaise: z.number().int().nonnegative().max(100_000_000_000).optional(),
  dueDay: z.number().int().min(1).max(31),
  startDate: z.string().datetime(),
  totalMonths: z.number().int().positive().max(600),
  remainingMonths: z.number().int().nonnegative().max(600),
  isActive: z.boolean().optional().default(true),
});

export const emiPatchSchema = emiSchema.partial();

export const budgetSchema = z.object({
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category"),
  monthlyLimitPaise: z.number().int().positive().max(100_000_000_000),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
});

export const budgetPatchSchema = budgetSchema.partial();
