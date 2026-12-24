import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../api/query-keys'
import { fetchCategories } from './api'

export const useCategories = () =>
  useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: fetchCategories,
  })
