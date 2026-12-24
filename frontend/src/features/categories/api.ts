import { apiGet } from '../../api/client'
import type { CategoryDto } from '../../api/types'

export const fetchCategories = (): Promise<CategoryDto[]> =>
  apiGet<CategoryDto[]>('/api/categories')
