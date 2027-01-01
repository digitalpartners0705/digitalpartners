import { PACKAGE_RANK } from '../data/checkoutPackages'

/** Courses with real lessons. Every other course stays on Coming soon. */
const LIVE_COURSE_SLUGS = new Set([
  'youtube',
  'public-speaking-course',
  'web-development',
  'communication-skills',
])

export const isCourseComingSoon = (course) => {
  const slug = String(course?.id || '').trim().toLowerCase()
  const title = String(course?.title || '').trim().toLowerCase()
  return !LIVE_COURSE_SLUGS.has(slug) && title !== 'youtube' && title !== 'communication skills'
}

const packageRank = (name) => PACKAGE_RANK[String(name || '').trim()] || 0

/** A plan unlocks its own courses and every lower plan. Higher plans stay locked. */
export const canViewCourse = (course, user) => {
  const userRank = packageRank(user?.knowledgePackage)
  const courseRank = packageRank(course?.packageName)
  if (!userRank || !courseRank) return false
  return userRank >= courseRank
}

export const getEnrolledCourses = (courses, user) => {
  if (!user?.knowledgePackage) return []
  return (courses || [])
    .filter((course) => canViewCourse(course, user))
    .sort((a, b) => Number(isCourseComingSoon(a)) - Number(isCourseComingSoon(b)))
}
