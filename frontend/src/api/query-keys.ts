export const queryKeys = {
  categories: {
    all: ['categories'] as const,
  },
  expenses: {
    all: ['expenses'] as const,
    month: (month: string) => ['expenses', month] as const,
  },
  summary: {
    all: ['summary'] as const,
    month: (month: string) => ['summary', month] as const,
  },
} as const
