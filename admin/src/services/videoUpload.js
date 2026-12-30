import api, { getToken } from './api'

const BASE = '/api/admin/video-uploads'
const CONCURRENCY = 4
const MAX_ATTEMPTS = 5
const SIGN_BATCH = 20
const SIGN_TTL_MS = 45 * 60 * 1000
const STALL_MS = 60000
const POLL_MS = 1000
const SPEED_WINDOW_MS = 15000

const apiBase = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const apiIsLocal = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(apiBase || '/', window.location.href).hostname)

export class UploadCancelled extends Error {
  constructor() {
    super('Upload cancelled')
    this.name = 'UploadCancelled'
  }
}

const statusOf = (error) => error?.response?.status || error?.status || 0
const isFatal = (error) => [400, 401, 404, 409, 410, 413, 415].includes(statusOf(error))
const messageOf = (error) => error?.response?.data?.message || error?.message || 'Could not upload the video'

const post = async (path, body, signal) => (await api.post(`${BASE}${path}`, body, { signal, timeout: 60000 })).data

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new UploadCancelled())
    const timer = setTimeout(done, ms)
    function done() {
      signal.removeEventListener('abort', stop)
      resolve()
    }
    function stop() {
      clearTimeout(timer)
      reject(new UploadCancelled())
    }
    signal.addEventListener('abort', stop, { once: true })
  })

const waitOnline = (signal) =>
  new Promise((resolve, reject) => {
    if (navigator.onLine) return resolve()
    const cleanup = () => {
      window.removeEventListener('online', online)
      signal.removeEventListener('abort', stop)
    }
    const online = () => {
      cleanup()
      resolve()
    }
    const stop = () => {
      cleanup()
      reject(new UploadCancelled())
    }
    window.addEventListener('online', online)
    signal.addEventListener('abort', stop, { once: true })
  })

const withRetry = async (task, signal, onRetry) => {
  for (let attempt = 1; ; attempt += 1) {
    if (signal.aborted) throw new UploadCancelled()
    try {
      return await task(attempt)
    } catch (error) {
      if (signal.aborted) throw new UploadCancelled()
      if (isFatal(error) || error.noRetry) throw error
      if (!navigator.onLine) {
        onRetry?.()
        await waitOnline(signal)
        attempt = 0
        continue
      }
      if (attempt >= MAX_ATTEMPTS) throw error
      onRetry?.()
      await wait(Math.min(15000, 1000 * 2 ** (attempt - 1)), signal)
    }
  }
}

const putPart = (url, blob, { headers = {}, signal, onSent, stallCheck = true }) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new UploadCancelled())
    const xhr = new XMLHttpRequest()
    let timer = null
    let stalled = false
    const arm = () => {
      clearTimeout(timer)
      if (stallCheck) {
        timer = setTimeout(() => {
          stalled = true
          xhr.abort()
        }, STALL_MS)
      }
    }
    const stop = () => xhr.abort()
    const finish = (fn) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      fn()
    }
    signal.addEventListener('abort', stop, { once: true })

    xhr.open('PUT', url)
    Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value))
    xhr.upload.onprogress = (event) => {
      arm()
      onSent(event.loaded)
    }
    xhr.onload = () =>
      finish(() => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve()
        let message = xhr.status === 413 ? 'The server rejected this upload because the part is too large' : ''
        try {
          message = JSON.parse(xhr.responseText).message || message
        } catch {
          // Storage errors are XML.
        }
        reject(Object.assign(new Error(message || `Upload failed (${xhr.status})`), { status: xhr.status }))
      })
    xhr.onerror = () => finish(() => reject(new Error('Connection lost while uploading the video')))
    xhr.onabort = () =>
      finish(() => reject(stalled ? new Error('The upload stalled. Check your connection.') : new UploadCancelled()))
    arm()
    xhr.send(blob)
  })

// Used only while the backend is still running a version without chunked uploads.
const legacyUpload = async ({ target, id, file }, onProgress, signal) => {
  const body = new FormData()
  if (target === 'course') {
    body.append('courseId', id)
    body.append('kind', 'lesson')
  }
  body.append('file', file)
  const path = target === 'course' ? '/api/admin/uploads' : `/api/admin/trainings/${id}/upload`
  try {
    const response = await api.post(path, body, {
      signal,
      onUploadProgress: (event) => {
        const loaded = Math.min(file.size, event.loaded || 0)
        onProgress({ phase: loaded >= file.size ? 'finishing' : 'uploading', loaded, total: file.size })
      },
    })
    return response.data.storageKey
  } catch (error) {
    if (signal.aborted) throw new UploadCancelled()
    throw error
  }
}

/**
 * Creates an upload that sends a video in parallel parts. Calling run() again after a
 * failure continues from the parts already stored.
 */
export function createVideoUpload({ target, id, file }) {
  let session = null
  let mode = 'direct'
  let partSize = 0
  let count = 0
  let anyStored = false
  const done = new Set()
  const signed = new Map()
  let signing = null

  const lengthOf = (n) => Math.min(partSize, file.size - (n - 1) * partSize)
  const blobOf = (n) => file.slice((n - 1) * partSize, (n - 1) * partSize + lengthOf(n))

  const urlFor = async (n, signal, fresh) => {
    if (fresh) signed.delete(n)
    while (!signed.has(n) || Date.now() - signed.get(n).at > SIGN_TTL_MS) {
      if (signing) {
        await signing.catch(() => {})
        continue
      }
      const batch = [n]
      for (let next = n + 1; next <= count && batch.length < SIGN_BATCH; next += 1) {
        const known = signed.get(next)
        if (!done.has(next) && (!known || Date.now() - known.at > SIGN_TTL_MS)) batch.push(next)
      }
      signing = post('/sign', { session, parts: batch }, signal)
        .then(({ urls }) => {
          Object.entries(urls).forEach(([part, url]) => signed.set(Number(part), { url, at: Date.now() }))
        })
        .finally(() => {
          signing = null
        })
      await signing
    }
    return signed.get(n).url
  }

  const discard = () => {
    if (session) post('/abort', { session }).catch(() => {})
    session = null
    done.clear()
    signed.clear()
    anyStored = false
  }

  const run = async (onProgress, signal) => {
    const total = file.size
    const inFlight = new Map()
    const samples = []
    let shown = 0
    let retrying = 0
    let lastEmit = 0
    let pollTimer = null
    let phase = 'uploading'

    const storedBytes = () => {
      let sum = 0
      done.forEach((n) => (sum += lengthOf(n)))
      inFlight.forEach((part, n) => {
        // Through a remote server the browser's own upload is usually the slow step.
        const credit =
          mode === 'direct' ? part.sent : apiIsLocal ? part.stored : Math.max(part.stored, part.sent * 0.9)
        sum += Math.min(lengthOf(n), credit)
      })
      return sum
    }

    const emit = (force = false) => {
      const now = Date.now()
      if (!force && now - lastEmit < 250) return
      lastEmit = now
      const bytes = storedBytes()
      shown = Math.max(shown, bytes)
      samples.push({ at: now, bytes })
      while (samples.length > 2 && now - samples[0].at > SPEED_WINDOW_MS) samples.shift()
      const span = (now - samples[0].at) / 1000
      const speed = span >= 2 ? Math.max(0, (bytes - samples[0].bytes) / span) : 0
      onProgress({
        phase: phase === 'uploading' && retrying > 0 ? 'retrying' : phase,
        mode,
        loaded: shown,
        total,
        speed,
        eta: speed > 0 ? (total - shown) / speed : null,
      })
    }

    onProgress({ phase: 'preparing', loaded: 0, total })

    try {
      if (session) {
        try {
          const status = await withRetry(() => post('/status', { session }, signal), signal)
          done.clear()
          status.done.forEach((n) => done.add(n))
        } catch (error) {
          if (statusOf(error) !== 410) throw error
          session = null
          done.clear()
          signed.clear()
          anyStored = false
        }
      }
      if (!session) {
        let started
        try {
          const body = { target, id, fileName: file.name, contentType: file.type, size: file.size }
          started = await withRetry(
            () =>
              post('', body, signal).catch((error) => {
                if (statusOf(error) === 503) error.noRetry = true
                throw error
              }),
            signal,
          )
        } catch (error) {
          if (statusOf(error) === 404 && !error.response?.data?.message) {
            return await legacyUpload({ target, id, file }, onProgress, signal)
          }
          throw error
        }
        session = started.session
        mode = started.mode
        partSize = started.partSize
        count = started.partCount
      }

      const poll = async () => {
        if (mode === 'relay' && inFlight.size) {
          try {
            const { parts } = await post('/progress', { session }, signal)
            Object.entries(parts).forEach(([n, sent]) => {
              const part = inFlight.get(Number(n))
              if (part) part.stored = sent
            })
          } catch {
            // Progress catches up when each part finishes.
          }
        }
        if (!signal.aborted && phase === 'uploading') emit(true)
      }
      let polling = false
      pollTimer = setInterval(async () => {
        if (polling) return
        polling = true
        await poll()
        polling = false
      }, POLL_MS)
      emit(true)

      const group = new AbortController()
      const stopGroup = () => group.abort()
      signal.addEventListener('abort', stopGroup, { once: true })

      const sendPart = async (n) => {
        const part = { sent: 0, stored: 0 }
        inFlight.set(n, part)
        let waiting = false
        const settle = () => {
          if (waiting) retrying -= 1
          waiting = false
        }
        try {
          await withRetry(
            async (attempt) => {
              settle()
              part.sent = 0
              part.stored = 0
              const onSent = (sent) => {
                part.sent = sent
                emit()
              }
              if (mode === 'direct') {
                const url = await urlFor(n, group.signal, attempt > 1)
                try {
                  await putPart(url, blobOf(n), { signal: group.signal, onSent })
                  return
                } catch (error) {
                  if (group.signal.aborted) throw error
                  // If storage refuses the browser before anything is stored, go through the server.
                  if (anyStored || !navigator.onLine || attempt < 2) throw error
                  mode = 'relay'
                  part.sent = 0
                }
              }
              await putPart(`${apiBase}${BASE}/parts/${n}`, blobOf(n), {
                signal: group.signal,
                onSent,
                stallCheck: false,
                headers: {
                  Authorization: `Bearer ${getToken()}`,
                  'Content-Type': 'application/octet-stream',
                  'X-Upload-Session': session,
                },
              })
            },
            group.signal,
            () => {
              part.sent = 0
              part.stored = 0
              if (!waiting) retrying += 1
              waiting = true
              emit(true)
            },
          )
          done.add(n)
          anyStored = true
        } finally {
          settle()
          inFlight.delete(n)
        }
        emit(true)
      }

      const queue = []
      for (let n = 1; n <= count; n += 1) if (!done.has(n)) queue.push(n)
      let failure = null
      const worker = async () => {
        while (queue.length && !group.signal.aborted) {
          try {
            await sendPart(queue.shift())
          } catch (error) {
            failure = failure || error
            group.abort()
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker))
      signal.removeEventListener('abort', stopGroup)
      if (signal.aborted) throw new UploadCancelled()
      if (failure) throw failure

      phase = 'finishing'
      clearInterval(pollTimer)
      emit(true)
      const { storageKey } = await withRetry(() => post('/complete', { session }, signal), signal)
      session = null
      return storageKey
    } catch (error) {
      if (signal.aborted || error instanceof UploadCancelled) throw new UploadCancelled()
      if (statusOf(error) === 410) {
        session = null
        done.clear()
        signed.clear()
        anyStored = false
      }
      const wrapped = new Error(messageOf(error))
      wrapped.canRetry =
        statusOf(error) === 410 || (Boolean(session) && ![400, 401, 413, 415].includes(statusOf(error)))
      throw wrapped
    } finally {
      clearInterval(pollTimer)
    }
  }

  return { run, discard }
}
