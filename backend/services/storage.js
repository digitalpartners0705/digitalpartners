const https = require('https')
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  ListPartsCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} = require('@aws-sdk/client-s3')
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')

const isConfigured = () =>
  Boolean(
    process.env.LIGHTSAIL_REGION &&
      process.env.LIGHTSAIL_BUCKET &&
      process.env.LIGHTSAIL_ACCESS_KEY_ID &&
      process.env.LIGHTSAIL_SECRET_ACCESS_KEY
  )

const client = () =>
  new S3Client({
    region: process.env.LIGHTSAIL_REGION,
    endpoint: `https://s3.${process.env.LIGHTSAIL_REGION}.amazonaws.com`,
    credentials: {
      accessKeyId: process.env.LIGHTSAIL_ACCESS_KEY_ID,
      secretAccessKey: process.env.LIGHTSAIL_SECRET_ACCESS_KEY,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })

const signedGet = async (key, expiresIn = 3600) => {
  if (!key || !isConfigured()) return null
  const command = new GetObjectCommand({
    Bucket: process.env.LIGHTSAIL_BUCKET,
    Key: key,
  })
  return getSignedUrl(client(), command, { expiresIn })
}

const putObject = async (key, body, contentType) => {
  await client().send(
    new PutObjectCommand({
      Bucket: process.env.LIGHTSAIL_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  )
}

const signedPut = async (key, contentType, expiresIn = 900) => {
  const command = new PutObjectCommand({
    Bucket: process.env.LIGHTSAIL_BUCKET,
    Key: key,
    ContentType: contentType,
  })
  return getSignedUrl(client(), command, { expiresIn })
}

const removeObject = async (key) => {
  if (!key || !isConfigured()) return
  await client().send(
    new DeleteObjectCommand({
      Bucket: process.env.LIGHTSAIL_BUCKET,
      Key: key,
    })
  )
}

let sharedClient = null
const multipartClient = () => {
  if (!sharedClient) sharedClient = client()
  return sharedClient
}

const target = (key, uploadId) => ({ Bucket: process.env.LIGHTSAIL_BUCKET, Key: key, UploadId: uploadId })

const createMultipart = async (key, contentType) => {
  const result = await multipartClient().send(
    new CreateMultipartUploadCommand({ Bucket: process.env.LIGHTSAIL_BUCKET, Key: key, ContentType: contentType })
  )
  return result.UploadId
}

const signPart = (key, uploadId, partNumber, expiresIn = 3600) =>
  getSignedUrl(multipartClient(), new UploadPartCommand({ ...target(key, uploadId), PartNumber: partNumber }), {
    expiresIn,
  })

const PART_CHUNK = 64 * 1024
const PART_IDLE_MS = 60000

// Sends one part and reports how many bytes have left the server.
const uploadPart = async (key, uploadId, partNumber, body, { onProgress, signal } = {}) => {
  const url = await signPart(key, uploadId, partNumber, 900)
  return new Promise((resolve, reject) => {
    let offset = 0
    const req = https.request(
      url,
      { method: 'PUT', headers: { 'Content-Length': body.length }, signal },
      (res) => {
        const chunks = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('error', reject)
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            onProgress?.(body.length)
            return resolve()
          }
          const text = Buffer.concat(chunks).toString()
          const error = new Error(text.match(/<Message>(.*?)<\/Message>/)?.[1] || `Storage returned ${res.statusCode}`)
          error.name = text.match(/<Code>(.*?)<\/Code>/)?.[1] || 'StorageError'
          error.status = res.statusCode
          reject(error)
        })
      }
    )
    req.setTimeout(PART_IDLE_MS, () => req.destroy(new Error('Storage upload timed out')))
    req.on('error', reject)

    let sent = 0
    const pump = () => {
      while (offset < body.length) {
        const chunk = body.subarray(offset, offset + PART_CHUNK)
        offset += chunk.length
        const ready = req.write(chunk, (error) => {
          if (error) return
          sent += chunk.length
          onProgress?.(sent)
        })
        if (!ready) return req.once('drain', pump)
      }
      req.end()
    }
    pump()
  })
}

const listParts = async (key, uploadId) => {
  const parts = []
  let marker
  do {
    const page = await multipartClient().send(
      new ListPartsCommand({ ...target(key, uploadId), PartNumberMarker: marker })
    )
    for (const part of page.Parts || []) {
      parts.push({ PartNumber: part.PartNumber, ETag: part.ETag, Size: part.Size })
    }
    marker = page.IsTruncated ? page.NextPartNumberMarker : undefined
  } while (marker)
  return parts.sort((a, b) => a.PartNumber - b.PartNumber)
}

const completeMultipart = (key, uploadId, parts) =>
  multipartClient().send(
    new CompleteMultipartUploadCommand({
      ...target(key, uploadId),
      MultipartUpload: { Parts: parts.map(({ PartNumber, ETag }) => ({ PartNumber, ETag })) },
    })
  )

const abortMultipart = (key, uploadId) =>
  multipartClient().send(new AbortMultipartUploadCommand(target(key, uploadId)))

const objectSize = async (key) => {
  try {
    const head = await multipartClient().send(new HeadObjectCommand({ Bucket: process.env.LIGHTSAIL_BUCKET, Key: key }))
    return head.ContentLength
  } catch (error) {
    if (error.$metadata?.httpStatusCode === 404) return null
    throw error
  }
}

const readRange = async (key, start, length, signal) => {
  const result = await multipartClient().send(
    new GetObjectCommand({
      Bucket: process.env.LIGHTSAIL_BUCKET,
      Key: key,
      Range: `bytes=${start}-${start + length - 1}`,
    }),
    { abortSignal: signal }
  )
  const data = Buffer.from(await result.Body.transformToByteArray())
  const total = Number(String(result.ContentRange || '').split('/')[1]) || data.length
  return { data, total }
}

// Browsers may only upload straight to the bucket when its CORS rules allow their origin.
const corsCache = new Map()
const allowsBrowserUpload = async (origin) => {
  if (!origin) return false
  const cached = corsCache.get(origin)
  if (cached && cached.until > Date.now()) return cached.allowed
  let allowed = false
  try {
    const url = new URL(await signedPut('cors-check', 'video/mp4', 60))
    const response = await fetch(url.origin + url.pathname, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT' },
      signal: AbortSignal.timeout(5000),
    })
    const allowOrigin = response.headers.get('access-control-allow-origin')
    allowed = response.ok && (allowOrigin === '*' || allowOrigin === origin)
  } catch {
    return false
  }
  if (corsCache.size > 50) corsCache.clear()
  corsCache.set(origin, { allowed, until: Date.now() + 60000 })
  return allowed
}

module.exports = {
  isConfigured,
  signedGet,
  signedPut,
  putObject,
  removeObject,
  createMultipart,
  signPart,
  uploadPart,
  listParts,
  completeMultipart,
  abortMultipart,
  objectSize,
  readRange,
  allowsBrowserUpload,
}
