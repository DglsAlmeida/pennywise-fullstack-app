import { z } from 'zod'

export const CATEGORY_NAMES = ['Groceries', 'Housing', 'Dining', 'Transit', 'Utilities'] as const
export type CategoryName = (typeof CATEGORY_NAMES)[number]

export const descriptionMessage = 'Description must be 1 to 120 characters'
export const amountMessage = 'Amount must be between 0.01 and 1,000,000 with at most 2 decimals'
export const dateMessage = 'Date must be a valid calendar date'
export const categoryMessage = 'Category must be one of the five allowed categories'

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/

export const isValidCalendarDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export const expenseSchema = z.object({
  description: z.string().trim().min(1, descriptionMessage).max(120, descriptionMessage),
  category: z.enum(CATEGORY_NAMES, { error: categoryMessage }),
  date: z.string().min(1, dateMessage).refine(isValidCalendarDate, dateMessage),
  amount: z
    .string()
    .trim()
    .min(1, amountMessage)
    .refine((value) => AMOUNT_PATTERN.test(value), amountMessage)
    .refine((value) => {
      const number = Number(value)
      return Number.isFinite(number) && number >= 0.01 && number <= 1_000_000
    }, amountMessage),
})

export type ExpenseFormValues = z.infer<typeof expenseSchema>
