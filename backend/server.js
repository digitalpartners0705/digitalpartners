const express = require('express')
const cors = require('cors')
require('dotenv').config()

const {
  waitForDatabase,
  initUsersTable,
  initCatalogTables,
  initAffiliateTables,
  initOrderTables,
  initTrainingTables,
  initContactTable,
  initAnnouncementTable,
  initAchievementTable,
  initPasswordResetTable,
} = require('./config/db')
const {
  seedCatalog,
  ensureAdmin,
  seedTrainingDays,
  seedAnnouncements,
  seedAchievements,
  backfillOrders,
} = require('./config/seed')
const { backfillDurations } = require('./services/videoDuration')
const healthRoutes = require('./routes/healthRoutes')
const authRoutes = require('./routes/authRoutes')
const courseRoutes = require('./routes/courseRoutes')
const adminRoutes = require('./routes/adminRoutes')
const affiliateRoutes = require('./routes/affiliateRoutes')
const contactRoutes = require('./routes/contactRoutes')

const app = express()
const PORT = process.env.PORT || 5000

// Needed so rate limits key on the real client IP behind proxies (Vercel/nginx).
app.set('trust proxy', 1)
app.use(cors())
app.use(express.json())

let readyPromise = null

const ensureReady = () => {
  if (!readyPromise) {
    readyPromise = (async () => {
      await waitForDatabase()
      await initUsersTable()
      await initCatalogTables()
      await initAffiliateTables()
      await initOrderTables()
      await initTrainingTables()
      await initContactTable()
      await initAnnouncementTable()
      await initAchievementTable()
      await initPasswordResetTable()
      await seedCatalog()
      await seedTrainingDays()
      await seedAnnouncements()
      await seedAchievements()
      await ensureAdmin()
      await backfillOrders()
      backfillDurations().catch((error) => console.error('Video length update failed:', error.message))
    })()
  }
  return readyPromise
}

app.use(async (req, res, next) => {
  try {
    await ensureReady()
    next()
  } catch (error) {
    console.error('Database connection failed:', error.message)
    res.status(503).json({
      message: 'Database unavailable. Check DATABASE_URL and that your database is running.',
    })
  }
})

app.use('/api', healthRoutes)
app.use('/api/contact', contactRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/affiliate', affiliateRoutes)

const start = async () => {
  try {
    await ensureReady()
    app.listen(PORT, (err) => {
      if (err) {
        console.error('Failed to start server:', err.message)
        process.exit(1)
      }
      console.log(`Server is running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Database connection failed:', error.message)
    console.error('Check DATABASE_URL in backend/.env and that your Supabase project is not paused.')
    process.exit(1)
  }
}

// Local / traditional hosting
if (require.main === module) {
  start()
}

// Vercel serverless
module.exports = app
