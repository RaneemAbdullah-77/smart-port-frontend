import { useEffect, useState } from 'react'
import { getCollection, type CollectionQuery } from './collectionApi'
import type { CollectionResult } from './types'

type UseCollectionState = {
  result: CollectionResult | null
  loading: boolean
  error: string | null
}

export function useCollection(endpoint: string, query: CollectionQuery) {
  const { page, size, sortBy, direction, search, filters } = query
  const filterKey = JSON.stringify(filters ?? {})

  const [state, setState] = useState<UseCollectionState>({
    result: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let active = true

    setState((current) => ({ ...current, loading: true, error: null }))

    getCollection(endpoint, {
      page,
      size,
      sortBy,
      direction,
      search,
      filters,
    })
      .then((response) => {
        if (!active) return

        if (!response.success) {
          setState({
            result: null,
            loading: false,
            error: response.messages || 'تعذر تحميل البيانات',
          })
          return
        }

        setState({
          result: response.result,
          loading: false,
          error: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) return

        const message =
          error instanceof Error && error.message
            ? error.message
            : 'تعذر الاتصال بالخادم'

        setState({
          result: null,
          loading: false,
          error: message,
        })
      })

    return () => {
      active = false
    }
  }, [
    endpoint,
    page,
    size,
    sortBy,
    direction,
    search,
    filterKey,
    filters,
  ])

  return state
}
