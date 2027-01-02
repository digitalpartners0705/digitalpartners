import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import MentorCard from '../components/MentorCard'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../context/AuthContext'
import { SOCIALS } from '../data/community'
import { MENTORS } from '../data/mentors'
import { PACKAGES, packagePath } from '../data/packages'

const stats = [
  { value: '100+', label: 'Expert mentors' },
  { value: '50+', label: 'Professional courses' },
  { value: '10K+', label: 'Learners' },
  { value: '4.8/5', label: 'Learner rating' },
]

const pillars = [
  {
    title: 'Learn',
    detail:
      'Structured packages take you from fundamentals to confident execution in communication, social media, paid ads, and AI-powered workflows.',
  },
  {
    title: 'Build',
    detail:
      'Every path is built around real campaigns, tools, and workflows so you can practise the same day and create proof of work.',
  },
  {
    title: 'Earn',
    detail:
      'Skills are meant to be used: in a career, with freelance clients, or through the optional Affiliate Program after you complete the required verification.',
  },
]

const values = [
  {
    title: 'Practical learning',
    detail: 'Every package is built around real campaigns, tools, and workflows you can use from day one.',
  },
  {
    title: 'Mentor guidance',
    detail: 'Learn with clear structure, expert instruction, and support when you need direction.',
  },
  {
    title: 'Career-ready skills',
    detail: 'Build proof of work across speaking, social, ads, and AI so you can grow faster in digital careers.',
  },
  {
    title: 'Clear learning paths',
    detail: 'Start with the package that matches your level, then upgrade later when you want ads, AI, and business skills.',
  },
  {
    title: 'Lifetime access',
    detail: 'Once payment is confirmed, you keep lifetime access to the courses included in the package you purchased.',
  },
  {
    title: 'Honest outcomes',
    detail: 'We teach skills and systems. Employment, freelance work, and income depend on your effort, practice, and market conditions.',
  },
]

const journey = [
  {
    step: '01',
    title: 'Choose a package',
    detail: 'Pick the path that matches your current level, from speaking confidence to a full digital business toolkit.',
  },
  {
    step: '02',
    title: 'Enrol and start',
    detail: 'Create your account, complete checkout, and open your learner dashboard as soon as payment is confirmed.',
  },
  {
    step: '03',
    title: 'Learn and practise',
    detail: 'Follow self-paced lessons, apply the workflows, and use mentor support and community channels when you get stuck.',
  },
  {
    step: '04',
    title: 'Certify and grow',
    detail: 'Complete your path, claim a shareable certificate, and upgrade within the package window if you want the next level.',
  },
]

const mentors = MENTORS

const audiences = [
  {
    title: 'Beginners',
    detail: 'Start with speaking, content, or social foundations. Prior experience is not required.',
  },
  {
    title: 'Creators',
    detail: 'Build a personal brand, a posting system, and a clearer path from attention to clients.',
  },
  {
    title: 'Freelancers',
    detail: 'Add ads, funnels, and delivery systems so you can offer a stronger digital service.',
  },
  {
    title: 'Business owners',
    detail: 'Learn paid traffic, lead generation, and AI workflows you can apply to your own growth.',
  },
]

const leaders = [
  {
    role: 'Founder & CEO',
    name: 'Aditya Dhiman',
    title: 'Founder & CEO, Digital Vidhya',
    bio: 'Aditya Dhiman is a visionary entrepreneur, digital marketing expert, and mentor with 7 years of experience in sales and marketing. With 4 years of specialized expertise in Meta Ads, he has successfully managed advertising budgets worth approximately ₹8 crore for leading companies and has mentored numerous students throughout his professional journey. Having experienced firsthand how the right skills can transform an individual’s career and financial future, he envisioned Digital Vidhya as a platform that empowers others to achieve similar growth. His mission is to make practical, industry-relevant education accessible to individuals across India, enabling them to turn their skills into real-world career and earning opportunities. Through Digital Vidhya, he aims to build a generation of skilled, confident, and financially independent individuals, contributing to his larger vision of a Skilled and Self-Reliant India.',
    photo: '/assets/leadership/aditya-dhiman.jpg',
    photoPosition: 'object-[center_18%]',
  },
  {
    role: 'Founder & COO',
    name: 'Archana Awasthi',
    title: 'Founder & Chief Operating Officer, Digital Vidhya',
    bio: 'Archana Awasthi is a passionate entrepreneur, content creator, and mentor with 4 years of experience in marketing, specializing in sales and content creation. Throughout her professional journey, she has generated significant sales for multiple companies while building a successful career through her skills, dedication, and determination. Her journey serves as an inspiration to young women who aspire to break barriers, pursue their ambitions, and establish their own identity. With her expertise in content creation, she has trained and mentored numerous aspiring creators, helping them understand the true potential of digital content. Having experienced the transformative power of content firsthand, she believes that creativity, when combined with the right skills and guidance, can unlock countless opportunities. Through Digital Vidhya, her vision is to empower individuals to discover their potential, build their personal brands, and become financially independent.',
    photo: '/assets/leadership/archana-awasthi.jpg',
    photoPosition: 'object-[center_18%]',
  },
  {
    role: 'Co-Founder',
    name: 'Natik Goyal',
    title: 'Co-Founder, Digital Vidhya',
    bio: 'Natik Goyal is a creative marketing professional with 3 years of experience in digital marketing and video editing. With a strong understanding of digital trends, creative strategies, and visual storytelling, he is passionate about helping businesses grow and establish a strong digital presence. He believes that creativity and technical skills, when combined with the right direction, can open new doors to professional growth. Through Digital Vidhya, his vision is to empower individuals with practical digital marketing and video editing skills, enabling them to transform their creativity into career opportunities and achieve financial independence.',
    photo: '/assets/leadership/natik-goyal.jpg',
    photoPosition: 'object-[center_22%]',
  },
  {
    role: 'Co-Founder & Managing Director',
    name: 'Atul Maurya',
    title: 'Co-Founder & Managing Director, Digital Vidhya',
    bio: 'With 3+ years of experience in the digital industry, I specialize in affiliate marketing, networking, social media marketing, leadership and team management. My vision is to make Digital Vidhya India’s No. 1 affiliate marketing company and a trusted freelancing platform. Over the next two years, my focus is to help people gain financial support through our affiliate program and build skills for lifelong growth through our freelancing program. Learn. Earn. Grow.',
    photo: '/assets/leadership/atul-maurya.jpg',
    photoPosition: 'object-[center_14%]',
  },
]

const affiliatePoints = [
  'Participation is optional. You can complete your courses without promoting Digital Vidhya.',
  'Affiliates share an assigned referral link or code and must disclose that they may earn a commission.',
  'Verified commissions are paid weekly after identity and bank verification (KYC).',
  'Higher packages unlock a higher affiliate commission tier.',
  'The affiliate workspace includes earnings, referral links, trainings, announcements, and a leaderboard.',
]

function About() {
  const { authOpen, authMode, signupDefaults, setAuthMode, closeAuth, handleAuthSuccess } = useAuth()
  const founders = leaders.filter((person) => person.role.startsWith('Founder'))
  const cofounders = leaders.filter((person) => person.role.startsWith('Co-Founder'))
  const leadersRef = useRef(null)
  const [leadersVisible, setLeadersVisible] = useState(false)

  useEffect(() => {
    const previous = document.title
    document.title = 'About Us | Digital Vidhya'
    window.scrollTo(0, 0)
    return () => {
      document.title = previous
    }
  }, [])

  useEffect(() => {
    const node = leadersRef.current
    if (!node) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLeadersVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setLeadersVisible(true)
      },
      { threshold: 0.18 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
      <Navbar />

      <main>
        <section className="relative overflow-hidden bg-ink-950 pt-28 text-white sm:pt-32">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.25),transparent_48%),radial-gradient(ellipse_at_85%_20%,rgba(245,193,74,0.14),transparent_40%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:pb-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">
                Digital Vidhya Private Limited
              </p>
              <h1 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.35rem]">
                Learn skills. Build a career. <span className="gold-text">Earn online.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-[17px]">
                Digital Vidhya is an online learning platform for career-ready digital skills. We help learners,
                creators, freelancers, and business owners master communication, social media, paid ads, and
                AI-powered workflows through structured packages, practical projects, and mentor-led guidance.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/#courses"
                  className="rounded-full bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold text-[#1a1203] transition hover:brightness-105"
                >
                  Explore packages
                </Link>
                <Link
                  to="/contact"
                  className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
                >
                  Contact us
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {stats.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-5 backdrop-blur-sm"
                >
                  <p className="text-2xl font-extrabold text-gold-300 sm:text-3xl">{item.value}</p>
                  <p className="mt-1 text-sm text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Who we are</p>
              <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight text-[#10203c]">
                A learning company built for practical digital work
              </h2>
            </div>
            <div className="space-y-4 text-base leading-7 text-slate-600">
              <p>
                Digital Vidhya Private Limited offers online courses and an optional Affiliate Program. Our
                programs are designed to take you from fundamentals to confident execution, whether you are
                starting fresh or levelling up.
              </p>
              <p>
                We focus on skills people can use in real work: speaking clearly, building a social presence,
                running Meta and Google campaigns, generating leads, and using AI tools to save time. The path
                is simple: enrol, learn, practise, and get certified, with support along the way.
              </p>
              <p>
                Digital Vidhya is based in India. Learners can reach the team through the official website,
                email, phone, and WhatsApp. Company updates and learner stories are also shared on Facebook,
                Instagram, YouTube, and LinkedIn.
              </p>
            </div>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {pillars.map((item) => (
              <article
                key={item.title}
                className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-[0_12px_30px_rgba(16,32,60,0.06)]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">{item.title}</p>
                <h3 className="mt-3 text-xl font-bold text-[#10203c]">{item.title} with Digital Vidhya</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[#f4f6f9]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Our purpose</p>
              <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight text-[#10203c]">
                Help people turn digital skills into real opportunity
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                We built Digital Vidhya for people who want more than a certificate. The goal is practical
                skill: the ability to speak with clarity, publish with a system, run campaigns, and use modern
                tools with confidence. Career growth, freelance work, and online income can follow from that
                practice. Results still depend on the learner’s effort and the market.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {values.map((item) => (
                <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Who we serve</p>
            <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight text-[#10203c]">
              Built for people at different starting points
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((item) => (
              <article key={item.title} className="rounded-2xl bg-ink-950 p-6 text-white">
                <h3 className="text-lg font-bold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-300">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-ink-950 text-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">How learning works</p>
                <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight">
                  A clear path from enrolment to certificate
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-slate-400">
                Courses are self-paced, with lifetime access to the lessons in the package you buy. Live
                sessions and mentoring follow the schedule stated in that package.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {journey.map((item) => (
                <article key={item.step} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                  <p className="text-sm font-extrabold tracking-[0.16em] text-gold-300">{item.step}</p>
                  <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{item.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Knowledge packs</p>
              <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight text-[#10203c]">
                Four packages, one growing skill path
              </h2>
              <p className="mt-3 text-base leading-7 text-slate-600">
                Start with the path that matches your level. Ads & Creative Expert includes Social Expert,
                and AI & Business Expert includes the full toolkit.
              </p>
            </div>
            <Link to="/#courses" className="text-sm font-semibold text-[#10203c] underline decoration-[#e8a317] underline-offset-4">
              View all packages
            </Link>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {PACKAGES.map((pkg) => (
              <article
                key={pkg.id}
                className="flex h-full flex-col rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">{pkg.shortLabel}</p>
                    <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#10203c]">{pkg.name}</h3>
                  </div>
                  {pkg.badge ? (
                    <span className="rounded-full bg-[#10203c] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                      {pkg.badge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{pkg.description}</p>
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {pkg.modules.map((module) => (
                    <li key={module.title} className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      <span className="font-semibold text-[#10203c]">{module.title}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{module.subtitle}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Link
                    to={packagePath(pkg.id)}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#10203c] transition hover:text-[#c48a09]"
                  >
                    View package details
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section ref={leadersRef} className="relative overflow-hidden bg-ink-950 text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(245,193,74,0.12),transparent_42%),radial-gradient(ellipse_at_90%_80%,rgba(37,99,235,0.16),transparent_40%)]" />
          <div className="leader-orb pack-orb pointer-events-none absolute -left-16 top-24 h-56 w-56 rounded-full bg-gold-400/10 blur-3xl" />
          <div className="leader-orb pack-orb pointer-events-none absolute -right-10 bottom-16 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" style={{ animationDelay: '1.4s' }} />
          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className={`mx-auto max-w-3xl text-center ${leadersVisible ? 'pack-rise' : 'motion-safe:translate-y-6 motion-safe:opacity-0'}`}>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Leadership</p>
              <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight sm:text-4xl">
                Founders and co-founders
              </h2>
              <p className="mt-3 text-base leading-7 text-slate-300">
                Meet the people who lead Digital Vidhya and guide the company, the learning experience, and
                the learner community.
              </p>
              <span className={`leader-line mx-auto mt-5 block h-0.5 rounded-full bg-gradient-to-r from-gold-300 to-gold-500 ${leadersVisible ? 'leader-line-in' : ''}`} />
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {founders.map((person, index) => (
                <article
                  key={person.name}
                  className={`leader-card overflow-hidden rounded-[1.75rem] border border-gold-400/25 bg-white/[0.04] shadow-[0_24px_80px_rgba(0,0,0,0.28)] ${
                    leadersVisible ? 'pack-rise' : 'motion-safe:translate-y-8 motion-safe:opacity-0'
                  }`}
                  style={{ animationDelay: `${0.12 + index * 0.12}s` }}
                >
                  <div className="leader-photo relative h-[24rem] overflow-hidden bg-[#07111f] sm:h-[28rem]">
                    <img
                      src={person.photo}
                      alt={person.name}
                      className={`h-full w-full object-cover ${person.photoPosition || 'object-[center_18%]'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950/55 via-transparent to-transparent" />
                  </div>
                  <div className="p-6 sm:p-7">
                    <span className="leader-role inline-flex w-fit rounded-full bg-gold-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-gold-300 ring-1 ring-gold-400/25">
                      {person.role}
                    </span>
                    <h3 className="mt-4 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-2xl font-extrabold tracking-tight sm:text-3xl">
                      {person.name}
                    </h3>
                    <p className="mt-2 text-sm font-semibold text-gold-300 sm:text-base">{person.title}</p>
                    <p className="mt-4 text-sm leading-7 text-slate-300 sm:leading-8">{person.bio}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {cofounders.map((person, index) => (
                <article
                  key={person.name}
                  className={`leader-card overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.04] shadow-[0_18px_50px_rgba(0,0,0,0.22)] ${
                    leadersVisible ? 'pack-rise' : 'motion-safe:translate-y-8 motion-safe:opacity-0'
                  }`}
                  style={{ animationDelay: `${0.36 + index * 0.12}s` }}
                >
                  <div className="leader-photo relative h-[22rem] overflow-hidden bg-[#07111f] sm:h-[24rem]">
                    <img
                      src={person.photo}
                      alt={person.name}
                      className={`h-full w-full object-cover ${person.photoPosition || 'object-[center_18%]'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950/45 via-transparent to-transparent" />
                  </div>
                  <div className="p-5 sm:p-6">
                    <span className="leader-role inline-flex w-fit rounded-full bg-gold-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-gold-300 ring-1 ring-gold-400/25">
                      {person.role}
                    </span>
                    <h3 className="mt-4 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-2xl font-extrabold tracking-tight">
                      {person.name}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-gold-300">{person.title}</p>
                    <p className="mt-4 text-sm leading-7 text-slate-300">{person.bio}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Mentors</p>
            <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight text-[#10203c]">
              Learn from people who work with real campaigns
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
              Get guided by mentors who work with real client projects, not theory alone.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {mentors.map((person) => (
              <MentorCard key={person.name} person={person} />
            ))}
          </div>
        </section>

        <section className="bg-ink-950 text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1fr] lg:px-8 lg:py-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Affiliate Program</p>
              <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight">
                An optional way to share Digital Vidhya
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-300">
                After enrolment, learners may choose to join the Affiliate Program. A learning account alone
                does not qualify anyone for commissions. Affiliates act independently, complete KYC, and follow
                the commission rules for their package.
              </p>
              <p className="mt-4 text-sm leading-6 text-slate-400">
                Digital Vidhya does not guarantee employment, freelance work, sales, income, or business
                success. Read the{' '}
                <Link to="/terms" className="font-semibold text-gold-300 underline underline-offset-2">
                  Terms & Conditions
                </Link>{' '}
                for enrolment, upgrades, refunds, and affiliate conduct.
              </p>
            </div>
            <ul className="space-y-3">
              {affiliatePoints.map((item) => (
                <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-slate-200">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Community</p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#10203c]">Stay connected while you learn</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Follow Digital Vidhya on our social channels for announcements, learner stories, and updates.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {SOCIALS.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-[#e8a317] hover:text-[#10203c]"
                  >
                    {social.name}
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-ink-950 p-6 text-white sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Support</p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight">Talk to the Digital Vidhya team</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Questions about packages, mentorship, enrolment, or your account can go to our support channels.
                We usually reply within one business day.
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                <li>
                  <a href="mailto:support@digitalvidhya.com" className="font-semibold text-gold-300 hover:text-gold-200">
                    support@digitalvidhya.com
                  </a>
                </li>
                <li>
                  <a href="tel:+919214071924" className="font-semibold text-white hover:text-gold-300">
                    +91 92140 71924
                  </a>
                </li>
                <li>
                  <a
                    href="https://wa.me/919214071924"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-white hover:text-gold-300"
                  >
                    WhatsApp chat
                  </a>
                </li>
                <li className="text-slate-400">Digital Vidhya HQ · Learning & Growth Hub · India</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="rounded-full bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold text-[#1a1203] transition hover:brightness-105"
                >
                  Open contact form
                </Link>
                <Link
                  to="/privacy-policy"
                  className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-[#fffdf8] p-6 ring-1 ring-[#f3e2b3] sm:p-8 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">Start learning</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#10203c] sm:text-3xl">
                Choose a package and begin your Digital Vidhya path
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Compare the four knowledge packs, create your account, and start building skills you can use in
                real work.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/#courses"
                className="rounded-full bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold text-[#1a1203] transition hover:brightness-105"
              >
                Explore packages
              </Link>
              <Link
                to="/contact"
                className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#10203c] transition hover:border-[#10203c]"
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <AuthModal
        isOpen={authOpen}
        mode={authMode}
        signupDefaults={signupDefaults}
        onModeChange={setAuthMode}
        onClose={closeAuth}
        onSuccess={handleAuthSuccess}
      />
    </div>
  )
}

export default About
