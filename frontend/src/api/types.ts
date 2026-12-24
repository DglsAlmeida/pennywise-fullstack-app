export type ExpenseDto = {
  id: number
  description: string
  category: string
  date: string
  amount: number
}

export type ExpensePayload = {
  description: string
  category: string
  date: string
  amount: number
}

export type CategoryDto = {
  name: string
  color: string
}

export type BudgetDto = {
  month: string
  amount: number
}

export type TopCategoryDto = {
  name: string
  amount: number
  percentage: number
}

export type CategoryTotalDto = {
  name: string
  color: string
  amount: number
  percentage: number
}

export type SummaryDto = {
  month: string
  totalSpent: number
  transactionCount: number
  budget: number
  remaining: number
  topCategory: TopCategoryDto | null
  categories: CategoryTotalDto[]
}
