import { useCallback, useEffect, useRef, useState } from 'react'
import { createVideoUpload, UploadCancelled } from '../services/videoUpload'

export default function useVideoUpload(target, id) {
  const [upload, setUpload] = useState(null)
  const active = useRef(null)

  const cancel = useCallback(() => {
    const current = active.current
    if (!current) return
    current.controller.abort()
    current.decide?.(false)
  }, [])

  const retry = useCallback(() => active.current?.decide?.(true), [])

  useEffect(() => cancel, [cancel])

  const busy = Boolean(upload)
  useEffect(() => {
    if (!busy) return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  const start = useCallback(
    async (file, slot) => {
      if (active.current) throw new Error('Wait for the current upload to finish')
      const job = createVideoUpload({ target, id, file })
      const current = { controller: new AbortController(), decide: null }
      active.current = current
      let latest = { name: file.name, slot, phase: 'preparing', loaded: 0, total: file.size }
      const show = (next) => {
        latest = { ...latest, ...next }
        if (active.current === current) setUpload(latest)
      }
      show({})

      try {
        for (;;) {
          try {
            return await job.run(
              (next) => show(next.phase === 'preparing' ? { phase: 'preparing' } : next),
              current.controller.signal,
            )
          } catch (error) {
            if (!error.canRetry) throw error
            show({ phase: 'failed', error: error.message, speed: 0, eta: null })
            const again = await new Promise((resolve) => {
              current.decide = resolve
            })
            current.decide = null
            if (!again) throw new UploadCancelled()
          }
        }
      } catch (error) {
        job.discard()
        throw error
      } finally {
        active.current = null
        setUpload(null)
      }
    },
    [target, id],
  )

  return { upload, start, cancel, retry }
}
