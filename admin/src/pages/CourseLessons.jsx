import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import UploadProgress from '../components/UploadProgress'
import useVideoUpload from '../hooks/useVideoUpload'
import api from '../services/api'
import { UploadCancelled } from '../services/videoUpload'
import { readVideoDuration, useVideoLabel } from '../utils/videoDuration'

const fieldClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500'

function Field({ label, children, className = '' }) {
  return (
    <label className={`block text-xs font-semibold uppercase tracking-wide text-slate-500 ${className}`}>
      {label}
      {children}
    </label>
  )
}

function CourseLessons() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [lessons, setLessons] = useState([])
  const [storageConfigured, setStorageConfigured] = useState(true)
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonFile, setLessonFile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editFile, setEditFile] = useState(null)
  const [savingLesson, setSavingLesson] = useState(false)
  const [adding, setAdding] = useState(false)
  const { upload, start: startUpload, cancel: cancelUpload, retry: retryUpload } = useVideoUpload('course', id)
  const addLabel = useVideoLabel(lessonFile)
  const editLabel = useVideoLabel(editFile)

  useEffect(() => {
    api.get('/api/admin/meta').then((response) => {
      setStorageConfigured(Boolean(response.data.storageConfigured))
    })
  }, [])

  useEffect(() => {
    setLoading(true)
    api
      .get(`/api/admin/courses/${id}`)
      .then((response) => {
        setCourse(response.data.course)
        setLessons(response.data.lessons || [])
        setError('')
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load this course'))
      .finally(() => setLoading(false))
  }, [id])

  const addLesson = async (event) => {
    event.preventDefault()
    setError('')
    setAdding(true)
    try {
      const length = readVideoDuration(lessonFile)
      const storageKey = lessonFile ? await startUpload(lessonFile, 'add') : null
      const response = await api.post(`/api/admin/courses/${id}/lessons`, {
        title: lessonTitle,
        durationSeconds: await length,
        storageKey,
      })
      setLessons((current) => [...current, response.data.lesson])
      setLessonTitle('')
      setLessonFile(null)
    } catch (err) {
      if (!(err instanceof UploadCancelled)) setError(err.response?.data?.message || err.message || 'Could not add the lesson')
    } finally {
      setAdding(false)
    }
  }

  const moveLesson = async (index, direction) => {
    const next = [...lessons]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    setLessons(next)
    try {
      const response = await api.post(`/api/admin/courses/${id}/lessons/reorder`, {
        ids: next.map((lesson) => lesson.id),
      })
      setLessons(response.data.lessons)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reorder lessons')
    }
  }

  const removeLesson = async (lesson) => {
    if (!window.confirm(`Delete “${lesson.title}”?`)) return
    try {
      await api.delete(`/api/admin/lessons/${lesson.id}`)
      setLessons((current) => current.filter((item) => item.id !== lesson.id))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the lesson')
    }
  }

  const startEdit = (lesson) => {
    setEditingId(lesson.id)
    setEditTitle(lesson.title)
    setEditFile(null)
    setError('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditFile(null)
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    if (!editingId) return
    setSavingLesson(true)
    setError('')
    try {
      const body = {
        title: editTitle.trim(),
      }
      if (editFile) {
        const length = readVideoDuration(editFile)
        body.storageKey = await startUpload(editFile, 'edit')
        body.durationSeconds = await length
      }
      const response = await api.patch(`/api/admin/lessons/${editingId}`, body)
      setLessons((current) => current.map((item) => (item.id === editingId ? response.data.lesson : item)))
      setEditingId(null)
      setEditFile(null)
    } catch (err) {
      if (!(err instanceof UploadCancelled)) setError(err.response?.data?.message || err.message || 'Could not update the lesson')
    } finally {
      setSavingLesson(false)
    }
  }

  const removeCourse = async () => {
    if (!course) return
    if (!window.confirm(`Delete “${course.title}”? This removes its lessons too.`)) return
    setDeleting(true)
    try {
      await api.delete(`/api/admin/courses/${id}`)
      navigate('/courses', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the course')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-64 animate-pulse rounded-lg bg-white" />
      </div>
    )
  }

  if (!course) {
    return <p className="text-sm text-red-600">{error || 'Could not load this course'}</p>
  }

  const published = course.status === 'published'

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/courses" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            ← All courses
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{course.title}</h1>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {published ? 'Published' : 'Draft'}
            </span>
            {course.packageName ? (
              <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {course.packageName}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {course.instructor}
            {course.tag ? ` · ${course.tag}` : ''}
            {` · ${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/courses/${id}/edit`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Edit course
          </Link>
          <button
            type="button"
            onClick={removeCourse}
            disabled={deleting}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete course'}
          </button>
        </div>
      </div>

      {!storageConfigured ? (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Storage is not connected yet. You can still add lesson titles. Video uploads work after the bucket keys are added.
        </p>
      ) : null}
      {error ? <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <section className="mt-5 rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Lessons</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}. Order is what learners see.
          </p>
        </div>

        <form onSubmit={addLesson} className="grid gap-3 border-b border-slate-100 bg-slate-50 p-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="Lesson title">
            <input
              value={lessonTitle}
              onChange={(event) => setLessonTitle(event.target.value)}
              placeholder="Introduction"
              className={fieldClass}
              required
            />
          </Field>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={adding || Boolean(upload)}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {adding ? 'Uploading...' : 'Add lesson'}
            </button>
          </div>
          <label className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500 md:col-span-2">
            Video
            <span className="mt-1.5 flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700">
              {lessonFile ? addLabel : 'Optional mp4, webm, or mov'}
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(event) => setLessonFile(event.target.files?.[0] || null)}
                className="sr-only"
              />
            </span>
          </label>
          {upload?.slot === 'add' ? <UploadProgress upload={upload} onCancel={cancelUpload} onRetry={retryUpload} /> : null}
        </form>

        {lessons.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">No lessons yet. Add the first one above.</p>
        ) : (
          <ol>
            {lessons.map((lesson, index) =>
              editingId === lesson.id ? (
                <li key={lesson.id} className="border-b border-slate-100 bg-slate-50 px-4 py-4 last:border-b-0">
                  <form onSubmit={saveEdit} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                    <Field label="Lesson title">
                      <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className={fieldClass} required />
                    </Field>
                    <div className="flex items-end gap-2">
                      <button
                        type="submit"
                        disabled={savingLesson || Boolean(upload)}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                      >
                        {savingLesson ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={savingLesson}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </div>
                    <label className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500 md:col-span-2">
                      Video
                      <span className="mt-1.5 flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700">
                        {editFile ? editLabel : lesson.hasVideo ? 'Keep current video, or choose a new file' : 'No video yet. Optional mp4, webm, or mov'}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={(event) => setEditFile(event.target.files?.[0] || null)}
                          className="sr-only"
                        />
                      </span>
                    </label>
                    {upload?.slot === 'edit' ? <UploadProgress upload={upload} onCancel={cancelUpload} onRetry={retryUpload} /> : null}
                  </form>
                </li>
              ) : (
                <li key={lesson.id} className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0 sm:flex-row sm:items-center">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{lesson.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lesson.duration ? (
                        <>
                          {lesson.duration}
                          <span className="mx-1.5 text-slate-300">·</span>
                        </>
                      ) : null}
                      {lesson.hasVideo ? 'Video ready' : 'No video'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveLesson(index, -1)}
                      disabled={index === 0}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLesson(index, 1)}
                      disabled={index === lessons.length - 1}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(lesson)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => removeLesson(lesson)} className="rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
                      Delete
                    </button>
                  </div>
                </li>
              ),
            )}
          </ol>
        )}
      </section>
    </div>
  )
}

export default CourseLessons
