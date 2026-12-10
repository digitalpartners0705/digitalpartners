const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email'
const DEFAULT_APP_URL = 'https://thedigitalvidhya.com'
const DEFAULT_SENDER_EMAIL = 'digitalpartners0705@gmail.com'
const DEFAULT_SENDER_NAME = 'Digital Vidhya'

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const rupees = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const apiKey = () => String(process.env.BREVO_API_KEY || process.env.brevo_api_key || '').trim()

const sender = () => ({
  email: String(process.env.BREVO_SENDER_EMAIL || DEFAULT_SENDER_EMAIL).trim(),
  name: String(process.env.BREVO_SENDER_NAME || DEFAULT_SENDER_NAME).trim() || DEFAULT_SENDER_NAME,
})

const appUrl = () => String(process.env.APP_URL || process.env.FRONTEND_URL || DEFAULT_APP_URL).replace(/\/$/, '')

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())

const wrapHtml = ({ title, greeting, bodyHtml, ctaLabel, ctaHref }) => {
  const button = ctaHref
    ? `<p style="margin:28px 0 8px;">
        <a href="${escapeHtml(ctaHref)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px;">
          ${escapeHtml(ctaLabel || 'Open Digital Vidhya')}
        </a>
      </p>`
    : ''

  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#f3f5f9;font-family:Arial,Helvetica,sans-serif;color:#12203a;">
    <div style="max-width:560px;margin:0 auto;padding:24px 16px;">
      <div style="background:#10131c;border-radius:16px 16px 0 0;padding:22px 28px;">
        <p style="margin:0;color:#5eead4;font-size:11px;letter-spacing:0.16em;font-weight:700;text-transform:uppercase;">Digital Vidhya</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;line-height:1.3;">${escapeHtml(title)}</h1>
      </div>
      <div style="background:#ffffff;border-radius:0 0 16px 16px;padding:28px;border:1px solid #e6eaf2;border-top:0;">
        <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">${escapeHtml(greeting)}</p>
        ${bodyHtml}
        ${button}
        <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#64748b;">If you did not expect this email, you can ignore it.</p>
      </div>
      <p style="margin:16px 8px 0;font-size:12px;color:#94a3b8;">© Digital Vidhya · ${escapeHtml(sender().email)}</p>
    </div>
  </body>
</html>`
}

const sendEmail = async ({ to, toName, subject, html, text }) => {
  const key = apiKey()
  const from = sender()
  const email = String(to || '').trim().toLowerCase()

  if (!key) {
    console.warn('Email skipped: Brevo API key is missing')
    return { ok: false, skipped: true }
  }
  if (!from.email || !isValidEmail(from.email)) {
    console.warn('Email skipped: BREVO_SENDER_EMAIL is missing or invalid')
    return { ok: false, skipped: true }
  }
  if (!isValidEmail(email)) {
    console.warn('Email skipped: recipient address is invalid')
    return { ok: false, skipped: true }
  }

  const response = await fetch(BREVO_ENDPOINT, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': key,
    },
    body: JSON.stringify({
      sender: from,
      to: [{ email, name: String(toName || '').trim() || undefined }],
      replyTo: { email: from.email, name: from.name },
      subject,
      htmlContent: html,
      textContent: text,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Brevo ${response.status}: ${detail.slice(0, 300)}`)
  }

  return { ok: true }
}

const queueEmail = (task) => {
  Promise.resolve()
    .then(task)
    .catch((error) => {
      console.error('Email send failed:', error.message)
    })
}

const sendWelcomeEmail = ({ name, email, referralCode }) => {
  const firstName = String(name || '').trim().split(/\s+/)[0] || 'there'
  const loginUrl = `${appUrl()}`
  const codeLine = referralCode
    ? `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;">Your referral code is <strong>${escapeHtml(referralCode)}</strong>. Share it when you invite others to join Digital Vidhya.</p>`
    : ''

  return sendEmail({
    to: email,
    toName: name,
    subject: 'Welcome to Digital Vidhya',
    html: wrapHtml({
      title: 'Your account is ready',
      greeting: `Hello ${firstName},`,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">Your Digital Vidhya account has been created successfully.</p>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">You can log in with this email address and start learning once your package is active.</p>
        ${codeLine}
      `,
      ctaLabel: 'Go to Digital Vidhya',
      ctaHref: loginUrl,
    }),
    text: [
      `Hello ${firstName},`,
      '',
      'Your Digital Vidhya account has been created successfully.',
      'You can log in with this email address and start learning once your package is active.',
      referralCode ? `Your referral code is ${referralCode}.` : '',
      '',
      loginUrl,
    ]
      .filter(Boolean)
      .join('\n'),
  })
}

const sendReferralJoinedEmail = ({ referrerName, referrerEmail, memberName }) => {
  const firstName = String(referrerName || '').trim().split(/\s+/)[0] || 'there'
  const joinedName = String(memberName || 'Someone').trim() || 'Someone'

  return sendEmail({
    to: referrerEmail,
    toName: referrerName,
    subject: `${joinedName} joined with your referral`,
    html: wrapHtml({
      title: 'New referral joined',
      greeting: `Hello ${firstName},`,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6;"><strong>${escapeHtml(joinedName)}</strong> just created an account using your referral.</p>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">You will see them in your referral list. Earnings start after they complete a package purchase.</p>
      `,
      ctaLabel: 'Open your dashboard',
      ctaHref: appUrl(),
    }),
    text: [
      `Hello ${firstName},`,
      '',
      `${joinedName} just created an account using your referral.`,
      'You will see them in your referral list. Earnings start after they complete a package purchase.',
      '',
      appUrl(),
    ].join('\n'),
  })
}

const sendPaymentReceivedEmail = ({ name, email, packageName, orderNumber, amount }) => {
  const firstName = String(name || '').trim().split(/\s+/)[0] || 'there'
  const pkg = String(packageName || 'your package').trim()
  const order = String(orderNumber || '').trim()
  const paid = rupees(amount)

  return sendEmail({
    to: email,
    toName: name,
    subject: `Payment received — ${pkg} is active`,
    html: wrapHtml({
      title: 'Payment received',
      greeting: `Hello ${firstName},`,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">We have received your payment. Your package purchase is complete and access is now active.</p>
        <div style="margin:18px 0;padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
          <p style="margin:0 0 8px;font-size:14px;color:#64748b;">Package</p>
          <p style="margin:0 0 14px;font-size:16px;font-weight:700;">${escapeHtml(pkg)}</p>
          <p style="margin:0 0 8px;font-size:14px;color:#64748b;">Amount received</p>
          <p style="margin:0 0 14px;font-size:16px;font-weight:700;">${escapeHtml(paid)}</p>
          ${
            order
              ? `<p style="margin:0 0 8px;font-size:14px;color:#64748b;">Order</p>
                 <p style="margin:0;font-size:16px;font-weight:700;">${escapeHtml(order)}</p>`
              : ''
          }
        </div>
        <p style="margin:0;font-size:15px;line-height:1.6;">You can log in now and start your courses.</p>
      `,
      ctaLabel: 'Start learning',
      ctaHref: appUrl(),
    }),
    text: [
      `Hello ${firstName},`,
      '',
      'We have received your payment. Your package purchase is complete and access is now active.',
      `Package: ${pkg}`,
      `Amount received: ${paid}`,
      order ? `Order: ${order}` : '',
      '',
      appUrl(),
    ]
      .filter(Boolean)
      .join('\n'),
  })
}

const sendPasswordResetOtpEmail = ({ name, email, otp, expiresMinutes = 10 }) => {
  const firstName = String(name || '').trim().split(/\s+/)[0] || 'there'
  const code = String(otp || '').trim()

  return sendEmail({
    to: email,
    toName: name,
    subject: `${code} is your Digital Vidhya password reset code`,
    html: wrapHtml({
      title: 'Reset your password',
      greeting: `Hello ${firstName},`,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">We received a request to reset the password for your Digital Vidhya account. Enter the 6-digit verification code below to continue:</p>
        <div style="margin:22px 0;padding:18px 20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;text-align:center;">
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;font-weight:700;">Verification Code</p>
          <p style="margin:0;font-size:32px;font-weight:800;letter-spacing:0.32em;color:#10203c;font-family:'Courier New',Courier,monospace;">${escapeHtml(code)}</p>
        </div>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#475569;">This code will expire in <strong>${expiresMinutes} minutes</strong> and can only be used once.</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">For your security, never share this code with anyone.</p>
      `,
    }),
    text: [
      `Hello ${firstName},`,
      '',
      'We received a request to reset the password for your Digital Vidhya account.',
      `Your 6-digit verification code is: ${code}`,
      '',
      `This code will expire in ${expiresMinutes} minutes and can only be used once.`,
      'If you did not request a password reset, you can safely ignore this email.',
    ].join('\n'),
  })
}

const notifySignupEmails = ({ user, sponsor }) => {
  if (user?.email) {
    queueEmail(() =>
      sendWelcomeEmail({
        name: user.full_name || user.fullName,
        email: user.email,
        referralCode: user.referral_code || user.referralCode,
      }),
    )
  }

  if (sponsor?.email && sponsor.email !== user?.email) {
    queueEmail(() =>
      sendReferralJoinedEmail({
        referrerName: sponsor.full_name || sponsor.fullName,
        referrerEmail: sponsor.email,
        memberName: user?.full_name || user?.fullName,
      }),
    )
  }
}

const notifyPaymentConfirmed = (order) => {
  const email = order?.buyer_email || order?.buyer?.email || order?.email
  if (!email) return

  queueEmail(() =>
    sendPaymentReceivedEmail({
      name: order.buyer_name || order.buyer?.name || order.full_name,
      email,
      packageName: order.package_name || order.packageName,
      orderNumber: order.order_number || order.orderNumber,
      amount: order.gross_amount ?? order.grossAmount,
    }),
  )
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendReferralJoinedEmail,
  sendPaymentReceivedEmail,
  sendPasswordResetOtpEmail,
  notifySignupEmails,
  notifyPaymentConfirmed,
}
