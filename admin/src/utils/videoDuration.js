import { useEffect, useState } from 'react'

const cache = new WeakMap()

const measure = (file) =>
  new Promise((resolve) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const finish = (seconds) => {
      clearTimeout(timer)
      video.onloadedmetadata = video.ondurationchange = video.onerror = null
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.max(1, Math.round(seconds)) : 0)
    }
    const timer = setTimeout(() => finish(0), 10000)
    video.preload = 'metadata'
    video.muted = true
    video.onerror = () => finish(0)
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration)) return finish(video.duration)
      // Some WebM recordings only reveal their length after seeking to the end.
      video.ondurationchange = () => {
        if (Number.isFinite(video.duration)) finish(video.duration)
      }
      video.currentTime = Number.MAX_SAFE_INTEGER
    }
    video.src = url
  })

/** Length of a local video in seconds, or 0 if this browser can't read it. */
export const readVideoDuration = (file) => {
  if (!file) return Promise.resolve(0)
  if (!cache.has(file)) cache.set(file, measure(file))
  return cache.get(file)
}

const formatDuration = (total) => {
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

export function useVideoLabel(file) {
  const [measured, setMeasured] = useState({ file: null, seconds: 0 })

  useEffect(() => {
    if (!file) return undefined
    let cancelled = false
    readVideoDuration(file).then((seconds) => {
      if (!cancelled) setMeasured({ file, seconds })
    })
    return () => {
      cancelled = true
    }
  }, [file])

  if (!file) return ''
  return measured.file === file && measured.seconds ? `${file.name} · ${formatDuration(measured.seconds)}` : file.name
}
