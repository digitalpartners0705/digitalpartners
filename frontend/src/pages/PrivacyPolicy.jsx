import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../context/AuthContext'

const sections = [
  {
    id: 'scope',
    title: '1. Scope and Application',
    body: [
      "This Policy applies to visitors, registered users and individuals who access or purchase services through the Company's website, online learning platform, digital courses and associated facilities. It governs the handling of personal information in connection with those services.",
    ],
  },
  {
    id: 'registration',
    title: '2. Registration and Platform Information',
    body: [
      'To create and manage a user account, Digital Vidhya collects the following registration details:',
    ],
    list: ['Full name', 'Mobile number', 'Email address', 'State'],
    after: [
      'The platform may also generate technical information during use, including IP address, browser and device type, login activity, session information and usage records. These details support platform operation and security.',
    ],
  },
  {
    id: 'purposes',
    title: '3. Purposes for Which Information Is Used',
    body: [
      'Information is processed to establish and administer user accounts; provide access to purchased courses and related learning services; manage payments and transaction records; provide support and service-related updates; improve platform performance; prevent fraud or misuse; resolve queries and disputes; and meet applicable legal, tax and regulatory obligations.',
      'Contact details are used for account, course, payment, verification and other necessary service communications. Digital Vidhya does not use such details to send promotional marketing messages.',
    ],
  },
  {
    id: 'kyc',
    title: '4. Identity Verification and KYC',
    body: [
      'KYC is a separate process from ordinary account registration. Where applicable, it involves bank account details, Permanent Account Number (PAN) and Aadhaar information, including an Aadhaar number only to the extent that its collection and processing are legally permitted.',
      'KYC information is used for identity verification, necessary financial processes and applicable compliance requirements. Aadhaar-based verification, collection and retention shall be subject to the Aadhaar Act and applicable UIDAI requirements. A full Aadhaar number will not be collected or retained where prohibited by law. Where consent is required, it will be obtained for the specified KYC purpose.',
    ],
  },
  {
    id: 'payments',
    title: '5. Payment and Transaction Privacy',
    body: [
      "Online purchases and payments are facilitated through the Company's payment gateway. The gateway receives the information necessary to process a payment, verify its status and administer any applicable refund.",
      'Digital Vidhya may retain purchase details, transaction references, payment confirmations, invoices and refund records for account administration, customer support, accounting and legal compliance.',
    ],
  },
  {
    id: 'confidentiality',
    title: '6. Confidentiality and Limited Disclosure',
    body: [
      "Personal and financial information provided to Digital Vidhya is maintained confidentially and used for the Company's service-related and internal operational purposes. The Company does not sell, rent or make users' personal information available to other parties for their independent commercial use.",
      "Limited information necessary for payment processing may be shared with the Company's payment gateway. Other disclosure will occur only where legally required, including a binding lawful request from a competent authority.",
    ],
  },
  {
    id: 'security',
    title: '7. Information Protection and Security',
    body: [
      'The Company adopts reasonable technical and administrative safeguards to protect personal information against unauthorised access, alteration, loss, disclosure and misuse. Access to personal and financial information is intended to be restricted to authorised personnel who require it for legitimate service-related purposes.',
      'While Digital Vidhya takes reasonable precautions, no electronic storage or internet transmission method can guarantee absolute security. Where legally required, the Company will take appropriate action and provide notifications in the event of a personal data breach.',
    ],
  },
  {
    id: 'retention',
    title: '8. Data Retention, Account Closure and Deletion',
    body: [
      "User information is retained for as long as it is necessary to maintain an active account and provide the associated services. Purchased courses remain available on a lifetime basis, subject to the Company's applicable Terms and Conditions. A period of ordinary inactivity alone does not result in automatic account deletion or the loss of purchased course access.",
      'A user who wishes to permanently delete an account must contact Digital Vidhya through its official support channel and submit a deletion request. The Company may also suspend or permanently close an account where the user engages in conduct that violates the applicable Terms and Conditions, subject to applicable law.',
      'Permanent account deletion may result in the loss of access to purchased courses. Following permanent account closure, the Company will remove the associated personal information through its applicable deletion process, except where information must lawfully be retained for financial records, taxation, compliance or the resolution of outstanding disputes.',
    ],
  },
  {
    id: 'cookies',
    title: '9. Cookies and Platform Technologies',
    body: [
      'The website may use cookies and similar technologies to maintain login sessions, support essential functionality, enhance security and understand how the platform is used.',
      'Users may manage or disable cookies through their browser settings. Certain functions may not operate correctly when essential cookies are disabled.',
    ],
  },
  {
    id: 'rights',
    title: '10. User Rights and Control over Information',
    body: [
      'Subject to applicable law, users may request access to their personal information, correction or updating of inaccurate information, and deletion of information that is no longer required. Where processing is based on consent, users may withdraw that consent.',
      "Requests to exercise privacy rights, or concerns regarding the handling of personal information, may be submitted through Digital Vidhya's official support channel. The Company will take reasonable steps to verify the identity of the requester and address the request in accordance with applicable law.",
      'If information is required to provide an ongoing service, the withdrawal of consent or deletion of the relevant data may affect the availability of that service. Any mandatory record retention requirements remain applicable.',
    ],
  },
  {
    id: 'amendments',
    title: '11. Review and Amendments to This Policy',
    body: [
      'Digital Vidhya may revise this Policy from time to time to reflect changes in its services, operational practices, technology or applicable legal requirements.',
      "The latest version of the Policy will be published on the Company's official website with a revised date. Where required by law, material changes will be communicated to affected users and renewed consent will be obtained.",
    ],
  },
]

function PrivacyPolicy() {
  const { authOpen, authMode, signupDefaults, setAuthMode, closeAuth, handleAuthSuccess } = useAuth()

  useEffect(() => {
    const previous = document.title
    document.title = 'Privacy Policy | Digital Vidhya'
    window.scrollTo(0, 0)
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
      <Navbar />

      <main>
        <section className="relative overflow-hidden bg-ink-950 pt-28 text-white sm:pt-32">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.25),transparent_48%),radial-gradient(ellipse_at_85%_20%,rgba(245,193,74,0.14),transparent_40%)]" />
          <div className="relative mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">
              Digital Vidhya Private Limited
            </p>
            <h1 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-3xl font-extrabold tracking-tight sm:text-5xl">
              Privacy <span className="gold-text">Policy</span>
            </h1>
            <p className="mt-4 text-sm font-medium text-slate-400">Last revised: 29 December 2026</p>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              Digital Vidhya Private Limited (the Company, we, us or our) values the privacy and trust of its
              users. This Privacy Policy explains how we collect, use, manage, protect and retain personal
              information in connection with our digital learning platform and related services.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
            <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">On this page</p>
              <nav className="mt-4 space-y-1.5" aria-label="Privacy Policy sections">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-white hover:text-[#10203c]"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </aside>

            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
              {sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-28 border-b border-slate-100 py-8 first:pt-0 last:border-b-0 last:pb-0">
                  <h2 className="text-xl font-bold tracking-tight text-[#10203c] sm:text-2xl">{section.title}</h2>
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="mt-4 text-base leading-7 text-slate-600">
                      {paragraph}
                    </p>
                  ))}
                  {section.list ? (
                    <ul className="mt-4 list-disc space-y-1.5 pl-5 text-base leading-7 text-slate-600">
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                  {section.after
                    ? section.after.map((paragraph) => (
                        <p key={paragraph} className="mt-4 text-base leading-7 text-slate-600">
                          {paragraph}
                        </p>
                      ))
                    : null}
                </section>
              ))}

              <div className="mt-10 rounded-2xl bg-ink-950 p-6 text-white sm:p-7">
                <h2 className="text-lg font-bold">Questions about this policy?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Contact Digital Vidhya through our official support channel for privacy requests, account
                  deletion, or concerns about how personal information is handled.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href="mailto:support@digitalvidhya.com"
                    className="rounded-full bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold text-[#1a1203] transition hover:brightness-105"
                  >
                    support@digitalvidhya.com
                  </a>
                  <Link
                    to="/contact"
                    className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
                  >
                    Contact us
                  </Link>
                  <Link
                    to="/terms"
                    className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
                  >
                    Terms & Conditions
                  </Link>
                </div>
              </div>
            </article>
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

export default PrivacyPolicy
