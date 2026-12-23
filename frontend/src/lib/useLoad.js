import { useCallback, useEffect, useState } from 'react'

/**
 * Loads data and reloads it when `key` changes. `load` receives an AbortSignal.
 * The previous data stays visible while new data loads.
 */
export function useLoad(load, key = '') {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: true, error: null }))
    load(controller.signal)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (!controller.signal.aborted) setState((s) => ({ ...s, error, loading: false }))
      })
    return () => controller.abort()
    // `load` is rebuilt on every render; `key` says when its result changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
