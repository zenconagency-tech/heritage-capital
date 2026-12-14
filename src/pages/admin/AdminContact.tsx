import { useState } from 'react'
import { Save } from 'lucide-react'
import { useContent } from '../../context/contentStore'
import type { ContactInfo } from '../../data/site'
import { updateAdminContent } from '../../services/adminApi'
import { AdminButton, Field, StatusNote } from './AdminUi'

type Status = 'idle' | 'saving' | 'success' | 'error'

function ContactForm({ initial, onSaved }: { initial: ContactInfo; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({
    phone: initial.phone,
    phoneHref: initial.phoneHref,
    email: initial.email,
    address: initial.address,
    hours: initial.hours,
    routing: initial.routing,
  })
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState<string | null>(null)

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSave() {
    setStatus('saving')
    setMessage(null)
    const { error } = await updateAdminContent(form)
    if (error) {
      setStatus('error')
      setMessage(error.message)
      return
    }
    await onSaved()
    setStatus('success')
    setMessage('Contact details saved.')
  }

  return (
    <div className="surface-card mt-8 p-5 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Phone (display)">
          <input className="input-field" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label="Phone link (tel:)" hint="Used for tap-to-call links.">
          <input className="input-field" value={form.phoneHref} onChange={(e) => set('phoneHref', e.target.value)} />
        </Field>
        <Field label="Email">
          <input className="input-field" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Address">
          <input className="input-field" value={form.address} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label="Hours">
          <input className="input-field" value={form.hours} onChange={(e) => set('hours', e.target.value)} />
        </Field>
        <Field label="Routing note">
          <input className="input-field" value={form.routing} onChange={(e) => set('routing', e.target.value)} />
        </Field>
      </div>

      <div className="mt-6 flex items-center justify-end">
        <AdminButton onClick={() => void handleSave()} disabled={status === 'saving'}>
          <Save className="size-4" aria-hidden="true" />
          {status === 'saving' ? 'Saving…' : 'Save changes'}
        </AdminButton>
      </div>

      {message && (
        <div className="mt-4">
          <StatusNote tone={status === 'error' ? 'error' : 'success'}>{message}</StatusNote>
        </div>
      )}
    </div>
  )
}

export function AdminContact() {
  const { contactInfo, hydrated, refresh } = useContent()

  return (
    <div>
      <div>
        <p className="eyebrow">Site content</p>
        <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Contact details</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
          Shown in the header, footer, contact page, and homepage.
        </p>
      </div>

      {hydrated ? (
        <ContactForm initial={contactInfo} onSaved={refresh} />
      ) : (
        <p className="mt-8 text-sm font-semibold text-brand-600">Loading content…</p>
      )}
    </div>
  )
}
