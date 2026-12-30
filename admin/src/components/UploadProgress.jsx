const formatBytes = (bytes) => {
  const size = Number(bytes) || 0
  if (size >= 1024 * 1024 * 1024) return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`
  if (size >= 1024) return `${Math.round(size / 1024)} KB`
  return `${size} B`
}

const formatEta = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return ''
  if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))} sec left`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 60) return `${minutes} min left`
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min left`
}

const LABELS = {
  preparing: 'Preparing upload…',
  uploading: 'Uploading video…',
  retrying: 'Connection problem. Retrying…',
  finishing: 'Finishing upload…',
  failed: 'Upload paused',
}

const BARS = { retrying: 'bg-amber-500', failed: 'bg-red-500', finishing: 'bg-emerald-500' }

function UploadProgress({ upload, onCancel, onRetry }) {
  const { name, phase, loaded, total, speed, eta, error } = upload
  const percent = phase === 'finishing' ? 100 : Math.min(99, Math.floor(total ? (loaded / total) * 100 : 0))
  const failed = phase === 'failed'
  const details = [`${formatBytes(loaded)} of ${formatBytes(total)}`]
  if (phase === 'uploading' && speed > 0) details.push(`${formatBytes(speed)}/s`, formatEta(eta))

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 md:col-span-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-800">{name}</p>
          <p className={`mt-0.5 text-xs ${failed ? 'text-red-600' : 'text-slate-500'}`} role="status">
            {LABELS[phase]}
          </p>
        </div>
        <p className="shrink-0 text-lg font-bold tabular-nums text-slate-900">{percent}%</p>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Video upload progress"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${BARS[phase] || 'bg-brand-600'} ${
            phase === 'finishing' ? 'animate-pulse' : ''
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {failed ? (
        <p className="mt-2 text-xs text-red-600">{String(error).replace(/\.$/, '')}. Retry to continue from where it stopped.</p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-slate-500">{details.filter(Boolean).join(' · ')}</p>
        {phase !== 'finishing' ? (
          <div className="flex gap-2">
            {failed ? (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Retry
              </button>
            ) : null}
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel upload
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default UploadProgress
