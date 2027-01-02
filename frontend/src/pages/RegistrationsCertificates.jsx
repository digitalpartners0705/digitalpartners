import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../context/AuthContext'

const documents = [
  {
    id: 'incorporation',
    kicker: 'Ministry of Corporate Affairs',
    title: 'Certificate of Incorporation',
    issuer: 'Government of India · Central Registration Centre',
    summary:
      'This certificate confirms that DIGITAL VIDHYA PRIVATE LIMITED was incorporated on 2 November 2026 under the Companies Act, 2013 as a company limited by shares.',
    preview: '/assets/company/certificate-of-incorporation.png',
    file: '/assets/company/COI_Digital_Vidhya_Private_Limited.pdf',
    downloadName: 'COI_Digital_Vidhya_Private_Limited.pdf',
    facts: [
      { label: 'Company name', value: 'DIGITAL VIDHYA PRIVATE LIMITED' },
      { label: 'Date of incorporation', value: '2 November 2026' },
      { label: 'Corporate Identity Number (CIN)', value: 'U85499UP2026PTC254368' },
      { label: 'Permanent Account Number (PAN)', value: 'AANCD2167M' },
      { label: 'Tax Deduction and Collection Account Number (TAN)', value: 'LKND12802G' },
      {
        label: 'Mailing address on the certificate',
        value:
          '614/P-002 (K-376) RAHIM, NAGAR DUDAULI FAIZULLAGAN, Ghaila, Lucknow, Lucknow- 226020, Uttar Pradesh',
      },
      { label: 'Issued at', value: 'Manesar, 2 November 2026' },
    ],
    note: 'Registration status and other company details can be verified on mca.gov.in.',
  },
  {
    id: 'gst',
    kicker: 'Goods and Services Tax',
    title: 'GST Registration Certificate',
    issuer: 'Government of India · Form GST REG-06',
    summary:
      'This Form GST REG-06 Registration Certificate confirms that DIGITAL VIDHYA PRIVATE LIMITED is registered under GST as a Private Limited Company, with Regular registration valid from 16 November 2026.',
    preview: '/assets/company/gst-registration-certificate.png',
    file: '/assets/company/GST_Certificate_Digital_Vidhya.pdf',
    downloadName: 'GST_Certificate_Digital_Vidhya.pdf',
    facts: [
      { label: 'Registration Number (GSTIN)', value: '09AANCD2167M1Z3' },
      { label: 'Legal Name', value: 'DIGITAL VIDHYA PRIVATE LIMITED' },
      { label: 'Trade Name', value: 'DIGITAL VIDHYA PRIVATE LIMITED' },
      { label: 'Constitution of Business', value: 'Private Limited Company' },
      {
        label: 'Address of Principal Place of Business',
        value:
          'Building No./Flat No.: 614/P-002 (K-376), Name Of Premises/Building: Rahim Nagar, Road/Street: DUDAULI FAIZULLAGANJ, City/Town/Village: Lucknow, District: Lucknow, State: Uttar Pradesh, PIN Code: 226020',
      },
      { label: 'Period of Validity', value: 'From 16/11/2026 to Not Applicable' },
      { label: 'Type of Registration', value: 'Regular' },
      { label: 'Date of issue of Certificate', value: '16/11/2026' },
    ],
    note: 'This is a system generated digitally signed Registration Certificate, issued based on electronic approval of the application on 16/11/2026.',
  },
  {
    id: 'udyam',
    kicker: 'Ministry of Micro, Small and Medium Enterprises',
    title: 'Udyam Registration Certificate',
    issuer: 'Government of India · Udyam Registration',
    summary:
      'This Udyam Registration Certificate confirms that DIGITAL VIDHYA PRIVATE LIMITED is registered as a Micro enterprise under the Ministry of MSME, with Udyam registration dated 2 January 2027.',
    preview: '/assets/company/udyam-registration-certificate.png',
    file: '/assets/company/Udyam_Certificate_Digital_Vidhya.pdf',
    downloadName: 'Udyam Certificate.pdf',
    layout: 'stacked',
    facts: [
      { label: 'Udyam Registration Number', value: 'UDYAM-UP-50-0324571' },
      { label: 'Name of Enterprise', value: 'DIGITAL VIDHYA PRIVATE LIMITED' },
      { label: 'Type of Enterprise', value: 'Micro' },
      { label: 'Major Activity', value: 'Services' },
      { label: 'Social Category of Entrepreneur', value: 'General' },
      {
        label: 'Official Address of Enterprise',
        value:
          'Flat/Door/Block No.: 614/P-002, Name of Premises/Building: (K-376), Village/Town: RAHIM NAGAR, Block: DUDAULI, Road/Street/Lane: FAIZULLAGANJ, City: LUCKNOW, District: LUCKNOW, State: UTTAR PRADESH, Pin: 226020',
      },
      { label: 'Date of Incorporation / Registration', value: '02/11/2026' },
      { label: 'Date of Commencement of Business', value: '02/11/2026' },
      { label: 'NIC Code', value: '85499 - Other educational services n.e.c.' },
      { label: 'Date of Udyam Registration', value: '02/01/2027' },
    ],
    note: 'This is a computer generated statement. No signature is required. Printed from udyamregistration.gov.in on 02/01/2027.',
  },
]

function DocumentCard({ document }) {
  const stacked = document.layout === 'stacked'

  const preview = (
    <a
      href={document.file}
      target="_blank"
      rel="noreferrer"
      className={`flex items-start justify-center bg-slate-100 p-4 sm:p-6 ${stacked ? 'border-t border-slate-200' : ''}`}
    >
      <img
        src={document.preview}
        alt={`${document.title} for Digital Vidhya Private Limited`}
        className={`h-auto w-full rounded-lg bg-white shadow-sm ring-1 ring-slate-200 ${stacked ? 'max-w-2xl' : 'max-w-xl'}`}
      />
    </a>
  )

  const info = (
    <div className="p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c48a09]">{document.kicker}</p>
      <h2 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-2xl font-extrabold tracking-tight text-[#10203c]">
        {document.title}
      </h2>
      <p className="mt-2 text-sm font-medium text-slate-500">{document.issuer}</p>
      <p className="mt-4 text-base leading-7 text-slate-600">{document.summary}</p>

      <dl className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50">
        {document.facts.map((fact) => (
          <div key={fact.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[11.5rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">{fact.label}</dt>
            <dd className="text-sm font-medium leading-6 text-[#10203c]">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-sm leading-6 text-slate-500">{document.note}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={document.file}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold text-[#1a1203] transition hover:brightness-105"
        >
          View document
        </a>
        <a
          href={document.file}
          download={document.downloadName}
          className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#10203c] transition hover:border-slate-400 hover:bg-slate-50"
        >
          Download PDF
        </a>
      </div>
    </div>
  )

  if (stacked) {
    return (
      <article id={document.id} className="scroll-mt-28 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {info}
        {preview}
      </article>
    )
  }

  return (
    <article id={document.id} className="scroll-mt-28 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        {preview}
        {info}
      </div>
    </article>
  )
}

function RegistrationsCertificates() {
  const { authOpen, authMode, signupDefaults, setAuthMode, closeAuth, handleAuthSuccess } = useAuth()

  useEffect(() => {
    const previous = document.title
    document.title = 'Company Documents | Digital Vidhya'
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
              Company <span className="gold-text">Documents</span>
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              Official company documents for Digital Vidhya Private Limited. The Certificate of Incorporation,
              GST Registration Certificate, and Udyam Registration Certificate below confirm that the company is
              incorporated, GST registered, and registered as a Micro enterprise.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <a
                href="#incorporation"
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 transition hover:border-gold-300/40 hover:bg-white/10"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-300">CIN</p>
                <p className="mt-2 text-sm font-semibold text-white">U85499UP2026PTC254368</p>
              </a>
              <a
                href="#gst"
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 transition hover:border-gold-300/40 hover:bg-white/10"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-300">GSTIN</p>
                <p className="mt-2 text-sm font-semibold text-white">09AANCD2167M1Z3</p>
              </a>
              <a
                href="#udyam"
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 transition hover:border-gold-300/40 hover:bg-white/10"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-300">UDYAM</p>
                <p className="mt-2 text-sm font-semibold text-white">UDYAM-UP-50-0324571</p>
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-8">
            {documents.map((document) => (
              <DocumentCard key={document.id} document={document} />
            ))}

            <div className="rounded-2xl bg-ink-950 p-6 text-white sm:p-7">
              <h2 className="text-lg font-bold">Need to verify a document?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Contact Digital Vidhya through our official support channel if you have a question about the
                Certificate of Incorporation, GST Registration Certificate, or Udyam Registration Certificate.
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

export default RegistrationsCertificates
