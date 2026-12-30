import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { CoursesComingSoonPanel } from '../../components/CoursesComingSoon'
import { useAuth } from '../../context/AuthContext'
import { getCourse, getPlayUrl, recordWatchTime } from '../../services/courses'
import { canViewCourse, isCourseComingSoon } from '../../utils/courses'
import { formatPlayerDuration } from '../../utils/videoDuration'

const positionKey = (lessonId) => `de_watch_pos_${lessonId}`

const readSavedPosition = (lessonId) => {
  if (!lessonId) return 0
  try {
    const stored = Number(localStorage.getItem(positionKey(lessonId)))
    return Number.isFinite(stored) && stored > 1 ? stored : 0
  } catch {
    return 0
  }
}

const writeSavedPosition = (lessonId, seconds) => {
  if (!lessonId || !Number.isFinite(seconds) || seconds < 1) return
  try {
    localStorage.setItem(positionKey(lessonId), String(Math.floor(seconds)))
  } catch {
    // Private browsing can block storage. Playback still continues.
  }
}

const clearSavedPosition = (lessonId) => {
  if (!lessonId) return
  try {
    localStorage.removeItem(positionKey(lessonId))
  } catch {
    // Ignore storage failures.
  }
}

function CourseWatch() {
  const { courseId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [videos, setVideos] = useState([])
  const [status, setStatus] = useState('loading')
  const [activeId, setActiveId] = useState(null)
  const [playUrl, setPlayUrl] = useState('')
  const watchRef = useRef({ lastTime: null, pending: 0 })
  const positionRef = useRef({})
  const courseIdRef = useRef(courseId)
  const activeIdRef = useRef(activeId)
  const packageRef = useRef(user?.knowledgePackage || '')
  const lessonParamRef = useRef(searchParams.get('lesson') || '')
  const lastPositionWriteRef = useRef(0)
  courseIdRef.current = courseId
  activeIdRef.current = activeId
  packageRef.current = user?.knowledgePackage || ''
  lessonParamRef.current = searchParams.get('lesson') || ''

  const flushWatch = (keepalive = false) => {
    const pending = Math.floor(watchRef.current.pending)
    const slug = courseIdRef.current
    const lessonId = activeIdRef.current
    if (pending < 1 || !slug || !lessonId) return
    watchRef.current.pending -= pending
    recordWatchTime(slug, lessonId, pending, { keepalive }).catch(() => {
      if (!keepalive) watchRef.current.pending += pending
    })
  }

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setCourse(null)
    setVideos([])
    setActiveId(null)
    setPlayUrl('')

    getCourse(courseId)
      .then((data) => {
        if (cancelled) return
        const viewer = { knowledgePackage: packageRef.current }
        if (!canViewCourse(data.course, viewer)) {
          setStatus('locked')
          return
        }
        if (isCourseComingSoon(data.course)) {
          setStatus('coming-soon')
          return
        }
        const lessons = data.lessons || []
        const requested = lessonParamRef.current
        setCourse(data.course)
        setVideos(lessons)
        setActiveId((current) => {
          if (requested && lessons.some((lesson) => lesson.id === requested)) return requested
          if (current && lessons.some((lesson) => lesson.id === current)) return current
          return lessons[0]?.id || null
        })
        setStatus('ready')
      })
      .catch((error) => {
        if (cancelled) return
        setStatus(error.response?.status === 404 ? 'missing' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [courseId])

  useEffect(() => {
    if (!course || status === 'loading') return
    if (!canViewCourse(course, { knowledgePackage: packageRef.current })) {
      setStatus('locked')
    }
  }, [user?.knowledgePackage, course, status])

  useEffect(() => {
    if (status !== 'ready' || !activeId) return
    if (searchParams.get('lesson') === activeId) return
    const next = new URLSearchParams(searchParams)
    next.set('lesson', activeId)
    setSearchParams(next, { replace: true })
  }, [status, activeId, searchParams, setSearchParams])

  useEffect(() => {
    if (!activeId) return undefined
    let cancelled = false
    setPlayUrl('')

    getPlayUrl(courseId, activeId)
      .then((data) => {
        if (!cancelled) setPlayUrl(data.url || '')
      })
      .catch(() => {
        if (!cancelled) setPlayUrl('')
      })

    return () => {
      cancelled = true
    }
  }, [activeId, courseId])

  useEffect(() => {
    watchRef.current = { lastTime: null, pending: 0 }
  }, [activeId])

  const rememberPosition = (lessonId, seconds) => {
    if (!lessonId || !Number.isFinite(seconds)) return
    positionRef.current[lessonId] = seconds
    writeSavedPosition(lessonId, seconds)
  }

  useEffect(() => {
    const onHide = () => {
      rememberPosition(activeIdRef.current, positionRef.current[activeIdRef.current])
      flushWatch(true)
    }
    window.addEventListener('pagehide', onHide)
    window.addEventListener('beforeunload', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('beforeunload', onHide)
      onHide()
    }
  }, [courseId])

  const onTimeUpdate = (event) => {
    const video = event.currentTarget
    if (!video || video.paused || video.seeking) return
    const lessonId = activeIdRef.current
    if (lessonId) positionRef.current[lessonId] = video.currentTime
    const now = video.currentTime
    const last = watchRef.current.lastTime
    watchRef.current.lastTime = now
    if (last == null) return
    const delta = now - last
    if (delta > 0 && delta < 2) watchRef.current.pending += delta
    if (watchRef.current.pending >= 10) flushWatch(false)
    const clock = Date.now()
    if (lessonId && clock - lastPositionWriteRef.current > 2000) {
      lastPositionWriteRef.current = clock
      writeSavedPosition(lessonId, now)
    }
  }

  const onSeeking = (event) => {
    const video = event.currentTarget
    watchRef.current.lastTime = video?.currentTime ?? null
    rememberPosition(activeIdRef.current, video?.currentTime)
  }

  const onMetadata = (event) => {
    const lessonId = activeIdRef.current
    const duration = formatPlayerDuration(event.currentTarget.duration)
    if (!duration) return
    setVideos((current) =>
      current.some((item) => item.id === lessonId && !item.durationSeconds)
        ? current.map((item) => (item.id === lessonId ? { ...item, duration } : item))
        : current,
    )
  }

  const onLoaded = (event) => {
    const video = event.currentTarget
    const lessonId = activeIdRef.current
    const saved = Math.max(Number(positionRef.current[lessonId]) || 0, readSavedPosition(lessonId))
    const duration = Number(video.duration) || 0
    if (saved > 1 && video.currentTime < 1 && (!duration || saved < duration - 5)) {
      video.currentTime = saved
    }
  }

  const onPause = (event) => {
    rememberPosition(activeIdRef.current, event.currentTarget?.currentTime)
    flushWatch(true)
  }

  const onEnded = () => {
    const lessonId = activeIdRef.current
    if (lessonId) {
      positionRef.current[lessonId] = 0
      clearSavedPosition(lessonId)
    }
    flushWatch(true)
  }

  if (status === 'coming-soon') {
    return <CoursesComingSoonPanel title="This course is coming soon" />
  }

  if (status === 'missing' || status === 'locked') {
    return <Navigate to={status === 'locked' ? '/dashboard/upgrade' : '/dashboard/browse'} replace />
  }

  if (status === 'loading') {
    return <p className="text-sm text-slate-500">Loading course...</p>
  }

  if (status === 'error' || !course) {
    return <p className="text-sm text-red-600">Could not load this course.</p>
  }

  const activeVideo = videos.find((video) => video.id === activeId) || (!activeId ? videos[0] : null)
  const certificateTo = `/dashboard/certificates?course=${encodeURIComponent(course.id)}`

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-600">{course.tag}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{course.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {course.instructor} · {videos.length} videos
          </p>
        </div>
        <Link
          to={certificateTo}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8" r="5" />
            <path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5" strokeLinejoin="round" />
          </svg>
          Get certificate
        </Link>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_20rem]">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="aspect-video bg-[#111827]">
            {playUrl ? (
              <video
                key={activeVideo?.id}
                className="h-full w-full bg-black"
                controls
                controlsList="nodownload"
                playsInline
                src={playUrl}
                onTimeUpdate={onTimeUpdate}
                onSeeking={onSeeking}
                onLoadedMetadata={onMetadata}
                onLoadedData={onLoaded}
                onPause={onPause}
                onEnded={onEnded}
                onContextMenu={(event) => event.preventDefault()}
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-300">
                {activeVideo?.hasVideo ? 'Loading video...' : 'No video uploaded for this lesson yet'}
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Lesson {videos.findIndex((video) => video.id === activeVideo?.id) + 1} of {videos.length}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{activeVideo?.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{course.description}</p>
          </div>
        </section>

        <aside className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-bold text-slate-900">Lessons</h2>
            <p className="mt-0.5 text-xs text-slate-500">{videos.length} in this course</p>
          </div>
          <ol className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
            {videos.map((video, index) => {
              const isActive = video.id === activeVideo?.id
              return (
                <li key={video.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(video.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left ${
                      isActive ? 'bg-brand-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                        isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm font-semibold ${isActive ? 'text-brand-700' : 'text-slate-900'}`}>
                        {video.title}
                      </span>
                      {video.duration ? (
                        <span className="mt-0.5 block text-xs text-slate-500">{video.duration}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </aside>
      </div>
    </div>
  )
}

export default CourseWatch
