export type ContactPayload = {
  name: string
  email: string
  topic: string
  message: string
  company?: string
}

export type ContactResult = {
  ok: boolean
  error?: string
}

const endpoint = (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined) || '/api/contact'

export async function submitContact(payload: ContactPayload): Promise<ContactResult> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const contentType = response.headers.get('content-type') ?? ''

    if (!response.ok) {
      let error = 'We could not send your message right now. Please try again shortly.'
      if (contentType.includes('application/json')) {
        try {
          const data = (await response.json()) as { error?: string }
          if (data?.error) error = data.error
        } catch {
          // ignore unparseable error bodies
        }
      }
      return { ok: false, error }
    }

    // A static host may rewrite unknown POST routes to index.html. Treat an
    // HTML "success" as a missing backend rather than a delivered message.
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        error: 'The contact form is not available right now. Please email us directly.',
      }
    }

    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'Network error. Please check your connection or email us directly.',
    }
  }
}
