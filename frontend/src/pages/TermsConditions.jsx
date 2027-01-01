import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../context/AuthContext'

const sections = [
  {
    id: 'enrolment',
    title: 'Enrolment and payment',
    body: [
      'Before you pay, check the course list, package price, applicable discounts and total amount shown at checkout. Your order confirmation identifies the package you purchased. Keep it along with your payment reference.',
      'Pay through the official Digital Vidhya checkout. An affiliate may share a referral link but may never collect your course fee through a personal bank account, UPI ID or wallet.',
      'If your bank debits your account but your enrolment does not appear, contact Customer Support with the payment reference before paying again.',
    ],
  },
  {
    id: 'lifetime-access',
    title: 'Lifetime course access',
    body: [
      'Once we confirm payment, you receive lifetime access to the courses included in your package. You can return to those courses after a break. Inactivity alone does not close your account or end your access.',
      'Live sessions and mentoring follow the schedule and availability stated in your package. A new course or a separately priced service is included only if it forms part of your purchase.',
    ],
  },
  {
    id: 'upgrades',
    title: 'Package upgrades',
    body: [
      'If you upgrade within one calendar month of your original purchase, we credit the amount you actually paid for your existing package. You pay the difference between that amount and the applicable price of the higher package. If you used a discount, the credit reflects your discounted payment.',
      'After one month, you can still upgrade by paying the full applicable price of the higher package. Your earlier payment no longer qualifies for credit.',
      'If the credit shown at checkout appears incorrect, send your original order reference to Customer Support before completing the upgrade.',
    ],
  },
  {
    id: 'refunds',
    title: 'Refunds and course use',
    subsections: [
      {
        title: 'Requesting a refund',
        body: [
          'You may cancel your purchase by submitting a refund request to Digital Vidhya Customer Support within 72 hours of purchase. We calculate this period from the transaction time on your payment confirmation. The deadline applies to submitting your request, even if we complete our review later.',
          'Use the support channel on our official website. Include your registered email address or mobile number, the package name and your transaction reference. If the request concerns an upgrade, include both payment references so we can identify the amount in question.',
          'An upgrade does not restart the cancellation period for the original purchase. Once the 72-hour period expires, we no longer accept voluntary cancellations of that purchase.',
        ],
      },
      {
        title: 'Refund calculation',
        body: [
          'For an approved voluntary cancellation, a 2% payment gateway charge and a 5% processing charge apply where permitted by law. We calculate both charges on the same eligible amount. When both apply, we deduct 7% and refund the remaining 93%.',
          'Where these fees count as cancellation charges, we apply them only if Digital Vidhya bears comparable charges when it cancels a confirmed order. We waive any deduction prohibited by law.',
          'We confirm the amount and deductions when we approve your request. The time it takes for the credit to appear depends on your bank or payment provider.',
        ],
      },
      {
        title: 'Payment errors and service complaints',
        body: [
          'If you were charged twice, cannot access a purchased course or received a service materially different from the offer, send us the order details and a description of the issue. We review these complaints separately from voluntary cancellations, including after 72 hours. Your statutory remedies remain available.',
        ],
      },
      {
        title: 'Use of course materials',
        body: [
          'You may use the skills you learn in your own work, including paid client projects. Access to lessons, recordings, templates and other materials is personal to you. Unless the relevant licence allows it, you may not resell, republish or distribute those materials.',
          "During live sessions, respect other participants' privacy. Obtain permission before recording a class or sharing another participant's messages, work or contact details.",
        ],
      },
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts and referrals',
    subsections: [
      {
        title: 'Registration and account security',
        body: [
          'Register with your full name, mobile number, email address and state. Keep these details current so we can verify your identity, help you recover access and send important service updates.',
          'You must be at least 14 years old to register for a learning account. If you are under 18, a parent or legal guardian must authorise your registration and enter into any required purchase agreement on your behalf.',
          'Use one account in your own name. If you lose access, contact Customer Support to recover it. False registration details, impersonation or duplicate accounts may lead to suspension or closure after review.',
          'Keep your login credentials private. Report any unfamiliar payment, referral activity or change to your account promptly. We handle personal information in accordance with our Privacy Policy.',
        ],
        privacyLink: true,
      },
      {
        title: 'Choosing or changing a sponsor',
        body: [
          'Your sponsor is the affiliate linked to your enrolment. You may change your sponsor after enrolment by contacting Customer Support directly. Provide your registered contact details and identify the sponsor you wish to select. We verify that the request comes from you and confirm the change.',
          'You can change your sponsor without creating another account. If there is a dispute about an earlier sale, we review the original referral and payment records separately.',
        ],
      },
      {
        title: 'Joining the Affiliate Program',
        body: [
          'Participation is optional. You may complete your courses without promoting Digital Vidhya, making referrals or meeting sales targets. A learning account alone does not qualify you to receive commissions.',
          'To participate, you must have the legal capacity to enter into the affiliate agreement and complete the required verification. Affiliates act independently and cannot make commitments on behalf of Digital Vidhya.',
        ],
      },
      {
        title: 'Referral links and attribution',
        body: [
          'Use the link or code assigned to your affiliate account. Disclose that you may earn a commission if someone purchases through your link. Let the customer review the offer and complete the purchase independently.',
          'If a referral appears to be missing, send Customer Support the relevant transaction reference. We check the recorded link, payment and enrolment details before correcting a referral.',
        ],
      },
    ],
  },
  {
    id: 'commissions',
    title: 'Commissions and conduct',
    subsections: [
      {
        title: 'Weekly commissions and bonuses',
        body: [
          'Your package and the commission schedule applicable to each qualifying sale determine the commission and any bonuses you earn. Joining the program, recruiting an affiliate or adding someone to a group earns no payment on its own.',
          'We distribute verified commissions weekly, subject to applicable tax deductions and completion of identity and bank verification (KYC). Submit verification details only through the official process. If a payment is missing, contact Customer Support with the relevant week and sale reference.',
        ],
      },
      {
        title: 'Disputed commissions',
        body: [
          'We may temporarily hold the affected commission while investigating suspected fraud, a disputed referral, a reversed payment or a discrepancy in verification details. We review the transaction records and any supporting information you provide.',
          'We communicate the outcome and release any amount confirmed as payable in the next applicable weekly cycle. If a refund or duplicate entry caused an overpayment, we explain the calculation before adjusting or recovering the excess as permitted by law.',
        ],
      },
      {
        title: 'Fair promotion and sponsor choice',
        body: [
          'Describe the package, price and commission conditions accurately. Do not fabricate sales, alter income screenshots, promise guaranteed earnings or offer unauthorised discounts or cashback. Never present a personal account as an official Digital Vidhya channel.',
          "Affiliates must respect a customer's choice of sponsor. Pressuring customers to switch, misleading them about another affiliate or offering an unauthorised incentive to redirect a sale constitutes poaching. We investigate complaints and may revoke promotional rights.",
        ],
      },
      {
        title: 'Income and professional outcomes',
        body: [
          "Digital Vidhya does not guarantee employment, freelance work, sales, income or business success. Individual results depend on skills, effort and market conditions. Testimonials describe individual experiences and cannot predict another person's results.",
        ],
      },
      {
        title: 'Account decisions and complaints',
        body: [
          'We may warn an affiliate, suspend promotions or end affiliate participation for a breach. Losing promotional rights alone does not affect access to purchased courses. Serious fraud, account misuse or unauthorised resale may lead to closure of the learning account.',
          'To request account deletion or challenge a decision, contact Customer Support through our official website. Permanent deletion may end course access. We acknowledge consumer complaints within 48 hours and address them within one month. Indian law governs these Terms and preserves your right to approach a competent consumer commission or court.',
        ],
      },
    ],
  },
]

function Paragraph({ children }) {
  return <p className="mt-4 text-base leading-7 text-slate-600">{children}</p>
}

function TermsConditions() {
  const { authOpen, authMode, signupDefaults, setAuthMode, closeAuth, handleAuthSuccess } = useAuth()

  useEffect(() => {
    const previous = document.title
    document.title = 'Terms & Conditions | Digital Vidhya'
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
              Terms & <span className="gold-text">Conditions</span>
            </h1>
            <p className="mt-4 text-sm font-medium text-slate-400">29 December 2026</p>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              Digital Vidhya Private Limited (“Digital Vidhya”, “we” or “us”) offers online courses and an
              optional Affiliate Program. These Terms govern your enrolment, access to course materials,
              package upgrades and refunds. They also set out how we handle sponsor changes, referral
              commissions and account disputes.
            </p>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              By enrolling in a course, you agree to the terms that apply to learners. The additional rules for
              affiliates apply only if you choose to participate in the Affiliate Program.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
            <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">On this page</p>
              <nav className="mt-4 space-y-1.5" aria-label="Terms and Conditions sections">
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
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-28 border-b border-slate-100 py-8 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <h2 className="text-xl font-bold tracking-tight text-[#10203c] sm:text-2xl">{section.title}</h2>
                  {section.body
                    ? section.body.map((paragraph) => <Paragraph key={paragraph}>{paragraph}</Paragraph>)
                    : null}
                  {section.subsections
                    ? section.subsections.map((subsection) => (
                        <div key={subsection.title} className="mt-8">
                          <h3 className="text-lg font-bold text-[#0f766e]">{subsection.title}</h3>
                          {subsection.body.map((paragraph) =>
                            subsection.privacyLink && paragraph.includes('Privacy Policy') ? (
                              <Paragraph key={paragraph}>
                                Keep your login credentials private. Report any unfamiliar payment, referral
                                activity or change to your account promptly. We handle personal information in
                                accordance with our{' '}
                                <Link
                                  to="/privacy-policy"
                                  className="font-semibold text-[#10203c] underline decoration-[#e8a317] underline-offset-2 hover:text-[#c48a09]"
                                >
                                  Privacy Policy
                                </Link>
                                .
                              </Paragraph>
                            ) : (
                              <Paragraph key={paragraph}>{paragraph}</Paragraph>
                            ),
                          )}
                        </div>
                      ))
                    : null}
                </section>
              ))}

              <div className="mt-10 rounded-2xl bg-ink-950 p-6 text-white sm:p-7">
                <h2 className="text-lg font-bold">Questions about these Terms?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Contact Digital Vidhya Customer Support for enrolment, refunds, sponsor changes, commissions
                  or account disputes.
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

export default TermsConditions
