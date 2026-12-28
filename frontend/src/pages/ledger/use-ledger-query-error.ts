import { useSyncExternalStore, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/query-keys'

const LEDGER_QUERY_ROOTS = new Set<string>([queryKeys.expenses.all[0], queryKeys.summary.all[0]])

export const useLedgerQueryError = () => {
  const queryClient = useQueryClient()
  const cache = queryClient.getQueryCache()

  const subscribe = useCallback(
    (onStoreChange: () => void) => cache.subscribe(onStoreChange),
    [cache],
  )

  const getSnapshot = useCallback(
    () =>
      cache
        .getAll()
        .find(
          (query) =>
            LEDGER_QUERY_ROOTS.has(String(query.queryKey[0])) &&
            query.state.status === 'error',
        )?.state.error ?? null,
    [cache],
  )

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
