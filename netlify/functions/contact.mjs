// Netlify Function (v2) that delivers contact-form messages via Resend.
// Required environment variables (set in the Netlify dashboard):
//   RESEND_API_KEY     - Resend API key
//   CONTACT_TO_EMAIL   - inbox that should receive messages
//   CONTACT_FROM_EMAIL - verified sender, e.g. "Heritage Capital <noreply@yourdomain.com>"

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const trim = (value, max) => String(value ?? '').trim().slice(0, max)

export default async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS })
  }

  if (request.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' })
  }

  let payload
  try {
    payload = await request.json()
  } catch {
    return json(400, { error: 'Invalid request body.' })
  }

  // Honeypot: silently accept and discard bot submissions.
  if (payload && typeof payload.company === 'string' && payload.company.trim() !== '') {
    return json(200, { ok: true })
  }

  const name = trim(payload?.name, 120)
  const email = trim(payload?.email, 160)
  const topic = trim(payload?.topic, 60)
  const message = trim(payload?.message, 5000)

  if (name.length < 2) return json(400, { error: 'Please enter your name.' })
  if (!isEmail(email)) return json(400, { error: 'Please enter a valid email address.' })
  if (message.length < 10) return json(400, { error: 'Please include a short message (10+ characters).' })

  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL
  const from = process.env.CONTACT_FROM_EMAIL

  if (!apiKey || !to || !from) {
    return json(503, {
      error: 'The contact form is not configured yet. Please email us directly.',
    })
  }

  const subject = `New Heritage Capital enquiry${topic ? `: ${topic}` : ''}`
  const html = `
    <h2>New contact form submission</h2>
    <p><strong>Name:</strong> ${escapeHtml(name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Topic:</strong> ${escapeHtml(topic || 'General')}</p>
    <p><strong>Message:</strong></p>
    <p>${escapeHtml(message).replace(/\n/g, '<br />')}</p>
  `

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject,
        html,
        text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic || 'General'}\n\n${message}`,
      }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      console.error('[contact] Resend error', response.status, detail)
      return json(502, { error: 'We could not send your message right now. Please try again shortly.' })
    }

    return json(200, { ok: true })
  } catch (error) {
    console.error('[contact] request failed', error)
    return json(502, { error: 'We could not send your message right now. Please try again shortly.' })
  }
}
