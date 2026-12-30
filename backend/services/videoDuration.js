const { query } = require('../config/db')
const storage = require('./storage')

const WINDOW = 64 * 1024
const MAX_READS = 40
const MAX_SECONDS = 48 * 60 * 60
const TIMEOUT_MS = 15000

const toSeconds = (value) => {
  const seconds = Number(value)
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > MAX_SECONDS) return 0
  return Math.max(1, Math.round(seconds))
}

// Reads small pieces of a stored file, so the length is found without downloading the video.
const openReader = async (key, signal) => {
  let reads = 1
  let start = 0
  let { data, total } = await storage.readRange(key, 0, WINDOW, signal)
  const read = async (offset, length) => {
    const size = Math.max(0, Math.min(length, total - offset))
    if (!size) return Buffer.alloc(0)
    if (offset < start || offset + size > start + data.length) {
      reads += 1
      if (reads > MAX_READS) throw Object.assign(new Error('Too many reads'), { unreadable: true })
      start = offset
      data = (await storage.readRange(key, offset, Math.max(size, WINDOW), signal)).data
    }
    return data.subarray(offset - start, offset - start + size)
  }
  return { read, total }
}

const readBox = async (reader, offset, end) => {
  if (offset + 8 > end) return null
  const head = await reader.read(offset, 16)
  if (head.length < 8) return null
  let size = head.readUInt32BE(0)
  let header = 8
  if (size === 1) {
    if (head.length < 16) return null
    size = Number(head.readBigUInt64BE(8))
    header = 16
  } else if (size === 0) {
    size = end - offset
  }
  if (size < header || offset + size > end) return null
  return { type: head.toString('latin1', 4, 8), body: offset + header, end: offset + size }
}

const findBox = async (reader, type, from, end) => {
  for (let offset = from; offset < end; ) {
    const box = await readBox(reader, offset, end)
    if (!box) return null
    if (box.type === type) return box
    offset = box.end
  }
  return null
}

// mvhd and mdhd share the same layout for timescale and duration.
const readHeaderTimes = async (reader, box) => {
  const body = await reader.read(box.body, Math.min(32, box.end - box.body))
  if (body[0] === 1) {
    if (body.length < 32) return { scale: 0, ticks: 0 }
    const ticks = body.readBigUInt64BE(24)
    return { scale: body.readUInt32BE(20), ticks: ticks === 0xffffffffffffffffn ? 0 : Number(ticks) }
  }
  if (body.length < 20) return { scale: 0, ticks: 0 }
  const ticks = body.readUInt32BE(16)
  return { scale: body.readUInt32BE(12), ticks: ticks === 0xffffffff ? 0 : ticks }
}

const mp4Duration = async (reader) => {
  const moov = await findBox(reader, 'moov', 0, reader.total)
  if (!moov) return 0
  const mvhd = await findBox(reader, 'mvhd', moov.body, moov.end)
  if (!mvhd) return 0
  const { scale, ticks } = await readHeaderTimes(reader, mvhd)
  if (!scale) return 0
  if (ticks) return ticks / scale

  const mvex = await findBox(reader, 'mvex', moov.body, moov.end)
  const mehd = mvex && (await findBox(reader, 'mehd', mvex.body, mvex.end))
  if (mehd) {
    const body = await reader.read(mehd.body, Math.min(12, mehd.end - mehd.body))
    if (body[0] === 1 && body.length >= 12) return Number(body.readBigUInt64BE(4)) / scale
    if (body[0] === 0 && body.length >= 8) return body.readUInt32BE(4) / scale
  }

  let longest = 0
  for (let offset = moov.body; offset < moov.end; ) {
    const trak = await findBox(reader, 'trak', offset, moov.end)
    if (!trak) break
    const mdia = await findBox(reader, 'mdia', trak.body, trak.end)
    const mdhd = mdia && (await findBox(reader, 'mdhd', mdia.body, mdia.end))
    if (mdhd) {
      const track = await readHeaderTimes(reader, mdhd)
      if (track.scale) longest = Math.max(longest, track.ticks / track.scale)
    }
    offset = trak.end
  }
  return longest
}

const readVint = (buf, offset, keepMarker) => {
  const first = buf[offset]
  if (!first) return null
  const length = Math.clz32(first) - 23
  if (offset + length > buf.length) return null
  let value = keepMarker ? first : first & (0xff >> length)
  let unknown = value === 0xff >> length
  for (let i = 1; i < length; i += 1) {
    value = value * 256 + buf[offset + i]
    if (buf[offset + i] !== 0xff) unknown = false
  }
  return { value: !keepMarker && unknown ? Infinity : value, length }
}

const readElement = (buf, offset) => {
  const id = readVint(buf, offset, true)
  const size = id && readVint(buf, offset + id.length, false)
  if (!size) return null
  const body = offset + id.length + size.length
  return { id: id.value, body, end: body + size.value, size: size.value }
}

const webmDuration = (buf) => {
  const ebml = readElement(buf, 0)
  const segment = ebml && readElement(buf, ebml.end)
  if (segment?.id !== 0x18538067) return 0
  for (let offset = segment.body; offset < buf.length; ) {
    const element = readElement(buf, offset)
    if (!element || element.id === 0x1f43b675) return 0
    if (element.id === 0x1549a966) {
      let scale = 1000000
      let ticks = 0
      const end = Math.min(element.end, buf.length)
      for (let inner = element.body; inner < end; ) {
        const child = readElement(buf, inner)
        if (!child || child.end > buf.length) break
        if (child.id === 0x2ad7b1 && child.size > 0 && child.size <= 6) scale = buf.readUIntBE(child.body, child.size)
        if (child.id === 0x4489 && child.size === 4) ticks = buf.readFloatBE(child.body)
        if (child.id === 0x4489 && child.size === 8) ticks = buf.readDoubleBE(child.body)
        inner = child.end
      }
      return (ticks * scale) / 1e9
    }
    offset = element.end
  }
  return 0
}

/** Returns the length in whole seconds, or 0 when the file does not state one. Throws on storage errors. */
const probeDuration = async (key) => {
  try {
    const reader = await openReader(key, AbortSignal.timeout(TIMEOUT_MS))
    const head = await reader.read(0, WINDOW)
    const isWebm = head.length >= 4 && head.readUInt32BE(0) === 0x1a45dfa3
    return toSeconds(isWebm ? webmDuration(head) : await mp4Duration(reader))
  } catch (error) {
    if (error.unreadable) return 0
    throw error
  }
}

/** Length for a newly attached video. The browser's reading is used only if the file can't be read here. */
const resolveDuration = async (key, fallback) => {
  if (!key) return { seconds: 0, checkedKey: null }
  const guessed = toSeconds(fallback)
  if (!storage.isConfigured()) return { seconds: guessed, checkedKey: null }
  try {
    return { seconds: (await probeDuration(key)) || guessed, checkedKey: key }
  } catch (error) {
    console.error('Video length check failed:', error.message)
    return { seconds: guessed, checkedKey: null }
  }
}

/** Corrects lengths that were typed in by hand for videos uploaded earlier. */
const backfillDurations = async () => {
  if (!storage.isConfigured()) return
  let fixed = 0
  for (const table of ['lessons', 'training_videos']) {
    const { rows } = await query(
      `SELECT id, storage_key, duration_seconds FROM ${table}
       WHERE storage_key IS NOT NULL AND duration_checked_key IS DISTINCT FROM storage_key`
    )
    for (const row of rows) {
      let seconds
      try {
        seconds = await probeDuration(row.storage_key)
      } catch (error) {
        console.error('Video length check failed:', error.message)
        continue
      }
      await query(
        `UPDATE ${table}
         SET duration_seconds = COALESCE(NULLIF($1::int, 0), duration_seconds), duration_checked_key = $2
         WHERE id = $3 AND storage_key = $2`,
        [seconds, row.storage_key, row.id]
      )
      if (seconds && seconds !== row.duration_seconds) fixed += 1
    }
  }
  if (fixed) console.log(`Updated the length of ${fixed} video(s)`)
}

module.exports = { probeDuration, resolveDuration, backfillDurations }
