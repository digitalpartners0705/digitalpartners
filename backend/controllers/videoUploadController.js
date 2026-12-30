const crypto = require('crypto')
const { query } = require('../config/db')
const storage = require('../services/storage')

const MB = 1024 * 1024
const MAX_SIZE = 5 * 1024 * MB
const MIN_PART_SIZE = 6 * MB
const MAX_PARTS = 1000
const MAX_SIGNED_AT_ONCE = 50
const SESSION_TTL_MS = 24 * 60 * 60 * 1000

const TYPES_BY_EXTENSION = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }
const VIDEO_TYPES = new Set(Object.values(TYPES_BY_EXTENSION))

const TARGETS = {
  course: { table: 'courses', prefix: (id) => `courses/${id}/lesson/`, missing: 'Course not found' },
  training: { table: 'training_days', prefix: (id) => `trainings/${id}/videos/`, missing: 'Training day not found' },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const safeFileName = (fileName) =>
  String(fileName || 'file')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(-80)

const resolveType = (contentType, fileName) => {
  if (VIDEO_TYPES.has(contentType)) return contentType
  if (contentType && contentType !== 'application/octet-stream') return null
  const extension = String(fileName || '').split('.').pop().toLowerCase()
  return TYPES_BY_EXTENSION[extension] || null
}

// The session is signed so later requests can only touch the upload this admin started.
const sign = (payload) =>
  crypto.createHmac('sha256', `video-upload:${process.env.JWT_SECRET}`).update(payload).digest('base64url')

const createSession = (data) => {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

const readSession = (token, userId) => {
  const [payload, signature] = String(token || '').split('.')
  if (!payload || !signature) return null
  const expected = Buffer.from(sign(payload))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null
  const session = JSON.parse(Buffer.from(payload, 'base64url').toString())
  if (session.userId !== userId || session.expires < Date.now()) return null
  return session
}

const partCount = (session) => Math.ceil(session.size / session.partSize)
const partLength = (session, partNumber) =>
  Math.min(session.partSize, session.size - (partNumber - 1) * session.partSize)
const validPart = (session, partNumber) =>
  Number.isInteger(partNumber) && partNumber >= 1 && partNumber <= partCount(session)

const isGone = (error) => error.name === 'NoSuchUpload' || error.$metadata?.httpStatusCode === 404
const gone = (res) => res.status(410).json({ message: 'This upload has expired. Please start it again.' })

const withSession = (handler, failure) => async (req, res) => {
  const session = readSession(req.get('x-upload-session') || req.body?.session, req.user.id)
  if (!session) return gone(res)
  try {
    return await handler(req, res, session)
  } catch (error) {
    if (isGone(error)) return gone(res)
    console.error(`${failure}:`, error.message)
    return res.status(502).json({ message: failure })
  }
}

const startUpload = async (req, res) => {
  try {
    if (!storage.isConfigured()) {
      return res.status(503).json({ message: 'Lightsail storage is not configured yet. Add the bucket keys in backend/.env.' })
    }
    const { target, id, fileName, contentType } = req.body || {}
    const size = Number(req.body?.size)
    const destination = Object.hasOwn(TARGETS, target) ? TARGETS[target] : null
    if (!destination || !UUID.test(String(id || ''))) return res.status(400).json({ message: 'Invalid upload target' })

    const type = resolveType(String(contentType || ''), fileName)
    if (!type) return res.status(400).json({ message: 'Use an mp4, webm, or mov video' })
    if (!Number.isSafeInteger(size) || size <= 0) return res.status(400).json({ message: 'This video file is empty' })
    if (size > MAX_SIZE) return res.status(400).json({ message: 'Video must be 5 GB or smaller' })

    const found = await query(`SELECT id FROM ${destination.table} WHERE id = $1`, [id])
    if (!found.rows[0]) return res.status(404).json({ message: destination.missing })

    const key = `${destination.prefix(found.rows[0].id)}${Date.now()}-${safeFileName(fileName)}`
    const partSize = Math.max(MIN_PART_SIZE, Math.ceil(size / MAX_PARTS / MB) * MB)
    const [uploadId, direct] = await Promise.all([
      storage.createMultipart(key, type),
      storage.allowsBrowserUpload(req.get('origin')),
    ])
    const session = { key, uploadId, size, partSize, userId: req.user.id, expires: Date.now() + SESSION_TTL_MS }

    return res.status(201).json({
      session: createSession(session),
      partSize,
      partCount: partCount(session),
      mode: direct ? 'direct' : 'relay',
    })
  } catch (error) {
    console.error('Start upload error:', error.message)
    return res.status(500).json({ message: 'Could not start the upload' })
  }
}

const signParts = withSession(async (req, res, session) => {
  const numbers = Array.isArray(req.body?.parts) ? req.body.parts.map(Number) : []
  if (!numbers.length || numbers.length > MAX_SIGNED_AT_ONCE || !numbers.every((n) => validPart(session, n))) {
    return res.status(400).json({ message: 'Invalid upload parts' })
  }
  const entries = await Promise.all(
    numbers.map(async (n) => [n, await storage.signPart(session.key, session.uploadId, n)])
  )
  return res.json({ urls: Object.fromEntries(entries) })
}, 'Could not prepare the upload')

// Bytes sent to storage for parts passing through this server, keyed by upload id.
const relayed = new Map()

const readPart = (req, expected) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let received = 0
    req.on('data', (chunk) => {
      received += chunk.length
      if (received > expected) {
        chunks.length = 0
        reject(Object.assign(new Error('Upload part is too large'), { status: 400 }))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () =>
      received === expected
        ? resolve(Buffer.concat(chunks))
        : reject(Object.assign(new Error('Upload part is incomplete'), { status: 400 }))
    )
    req.on('error', reject)
    req.on('close', () => reject(new Error('Upload part was interrupted')))
  })

const relayPart = withSession(async (req, res, session) => {
  const partNumber = Number(req.params.partNumber)
  if (!validPart(session, partNumber)) return res.status(400).json({ message: 'Invalid upload part' })
  if (req.get('content-type') !== 'application/octet-stream') {
    return res.status(415).json({ message: 'Invalid upload part' })
  }

  let body
  try {
    body = await readPart(req, partLength(session, partNumber))
  } catch (error) {
    if (!error.status) return undefined
    return res.status(error.status).json({ message: error.message })
  }

  const controller = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) controller.abort()
  })

  const parts = relayed.get(session.uploadId) || new Map()
  relayed.set(session.uploadId, parts)
  const entry = { sent: 0 }
  parts.set(partNumber, entry)
  try {
    await storage.uploadPart(session.key, session.uploadId, partNumber, body, {
      signal: controller.signal,
      onProgress: (sent) => {
        entry.sent = sent
      },
    })
    return res.json({ ok: true })
  } catch (error) {
    if (controller.signal.aborted) return undefined
    throw error
  } finally {
    if (parts.get(partNumber) === entry) parts.delete(partNumber)
    if (!parts.size && relayed.get(session.uploadId) === parts) relayed.delete(session.uploadId)
  }
}, 'Could not upload part of the video')

const relayProgress = withSession(async (req, res, session) => {
  const parts = relayed.get(session.uploadId) || new Map()
  return res.json({ parts: Object.fromEntries([...parts].map(([n, entry]) => [n, entry.sent])) })
}, 'Could not read upload progress')

const uploadStatus = withSession(async (req, res, session) => {
  try {
    const parts = await storage.listParts(session.key, session.uploadId)
    const done = parts.filter((p) => validPart(session, p.PartNumber) && p.Size === partLength(session, p.PartNumber))
    return res.json({ done: done.map((p) => p.PartNumber) })
  } catch (error) {
    if (isGone(error) && (await storage.objectSize(session.key)) === session.size) {
      return res.json({ done: Array.from({ length: partCount(session) }, (_, i) => i + 1) })
    }
    throw error
  }
}, 'Could not check the upload')

const completeUpload = withSession(async (req, res, session) => {
  try {
    const parts = await storage.listParts(session.key, session.uploadId)
    const complete =
      parts.length === partCount(session) &&
      parts.every((p, i) => p.PartNumber === i + 1 && p.Size === partLength(session, p.PartNumber))
    if (!complete) return res.status(409).json({ message: 'Some parts of the video are missing. Please retry.' })
    await storage.completeMultipart(session.key, session.uploadId, parts)
  } catch (error) {
    // A retried request after a lost response finds the finished file.
    if (!isGone(error) || (await storage.objectSize(session.key)) !== session.size) throw error
  }
  return res.json({ storageKey: session.key })
}, 'Could not finish the upload')

const abortUpload = withSession(async (req, res, session) => {
  try {
    await storage.abortMultipart(session.key, session.uploadId)
  } catch (error) {
    if (!isGone(error)) throw error
  }
  return res.json({ ok: true })
}, 'Could not cancel the upload')

module.exports = { startUpload, signParts, relayPart, relayProgress, uploadStatus, completeUpload, abortUpload }
