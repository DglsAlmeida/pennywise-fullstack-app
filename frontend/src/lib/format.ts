export const toCents = (amount: number): number => {
  return Math.round(amount * 100)
}

export const formatCurrency = (cents: number): string => {
  const sign = cents < 0 ? '-' : ''
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(cents) / 100)
  return `${sign}$${formatted}`
}

export const formatDate = (iso: string): string => {
  const parts = iso.split('-')
  if (parts.length !== 3) return iso
  const [year, month, day] = parts.map(Number)
  const date = new Date(year, month - 1, day)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const formatMonth = (month: string): string => {
  const parts = month.split('-')
  if (parts.length !== 2) return month
  const [year, monthNumber] = parts.map(Number)
  const date = new Date(year, monthNumber - 1, 1)
  if (Number.isNaN(date.getTime())) return month
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export const formatMonthName = (month: string): string => {
  const parts = month.split('-')
  if (parts.length !== 2) return month
  const [year, monthNumber] = parts.map(Number)
  const date = new Date(year, monthNumber - 1, 1)
  if (Number.isNaN(date.getTime())) return month
  return date.toLocaleDateString('en-US', { month: 'long' })
}

export const dateKeyLocal = (date: Date): string => {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const monthKeyLocal = (date: Date): string => {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export const percentHalfUp = (part: number, whole: number): number => {
  if (whole <= 0) return 0
  if (part <= 0) return 0
  return Math.floor((part * 200 + whole) / (2 * whole))
}
