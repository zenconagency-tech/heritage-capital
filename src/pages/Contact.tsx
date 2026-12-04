import { useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, Clock3, Mail, MapPin, Phone, ShieldCheck, TriangleAlert } from 'lucide-react'
import { FaqList } from '../components/FaqList'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { useContent } from '../context/contentStore'
import { faqs } from '../data/site'
import { submitContact } from '../services/contact'
import { pageHeroes } from '../data/pageHeroes'

type Status = 'idle' | 'submitting' | 'success' | 'error'

export function Contact() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const { contactInfo } = useContent()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)

    setStatus('submitting')
    setError(null)

    const result = await submitContact({
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      topic: String(data.get('topic') ?? ''),
      message: String(data.get('message') ?? ''),
      company: String(data.get('company') ?? ''),
    })

    if (result.ok) {
      setStatus('success')
    } else {
      setError(result.error ?? 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  return (
    <>
      <PageHero
        image={pageHeroes.contact}
        eyebrow="Contact"
        title="We're here when it matters."
        description="Ask a question, open an account, or talk through a financial decision with someone who will actually listen."
        crumb="Contact"
      >
        <a
          href={contactInfo.phoneHref}
          className="inline-flex items-center gap-2 rounded-full bg-gold-300 px-5 py-3 text-sm font-semibold text-brand-950 shadow-card transition-colors hover:bg-gold-200"
        >
          <Phone className="size-4" aria-hidden="true" />
          {contactInfo.phone}
        </a>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="surface-card p-8 sm:p-10">
            <h2 className="text-2xl font-semibold">Send a secure message</h2>
            <p className="mt-2 text-sm leading-7 text-brand-600">
              Share a few details and we'll point you in the right direction.
            </p>
            <p className="mt-4 rounded-2xl bg-gold-50 px-4 py-3 text-xs leading-6 text-brand-700">
              Prefer email? You can reach us directly at{' '}
              <a
                className="font-semibold underline decoration-gold-300 underline-offset-4"
                href={`mailto:${contactInfo.email}`}
              >
                {contactInfo.email}
              </a>
              .
            </p>

            {status === 'success' ? (
              <div role="status" className="mt-8 rounded-3xl bg-brand-50 p-8">
                <CheckCircle2 className="size-9 text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-xl font-semibold">Message sent</h3>
                <p className="mt-2 text-sm leading-7 text-brand-700">
                  Thanks for reaching out. A member of our team will reply within one business day.
                  You can also email us directly at {contactInfo.email}.
                </p>
                <button
                  type="button"
                  className="mt-6 rounded-full border border-brand-300 bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                  onClick={() => setStatus('idle')}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
                <div className="absolute left-[-9999px]" aria-hidden="true">
                  <label htmlFor="company">Company</label>
                  <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="topic" className="block text-sm font-semibold">
                    What can we help with?
                  </label>
                  <select id="topic" name="topic" required defaultValue="" className="input-field">
                    <option value="" disabled>
                      Choose a topic
                    </option>
                    <option value="personal">Personal banking</option>
                    <option value="business">Business banking</option>
                    <option value="lending">Loans and credit</option>
                    <option value="wealth">Wealth and retirement</option>
                    <option value="investment">Investment account</option>
                    <option value="support">Existing account support</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-semibold">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={5}
                    required
                    minLength={10}
                    placeholder="Tell us a little about what you need"
                    className="input-field resize-y"
                  />
                </div>

                {status === 'error' && error && (
                  <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                    <p className="flex items-start gap-2 font-medium">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                    <a
                      className="mt-2 inline-block font-semibold underline decoration-red-300 underline-offset-4"
                      href={`mailto:${contactInfo.email}`}
                    >
                      Email {contactInfo.email}
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex items-center justify-center rounded-full bg-brand-950 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {status === 'submitting' ? 'Sending…' : 'Send message'}
                </button>
                <p className="text-xs leading-5 text-brand-500">
                  We never ask for account numbers, passwords, or card details over this form.
                </p>
              </form>
            )}
          </div>

          <div className="grid gap-5">
            <div className="surface-card p-6">
              <Phone className="size-6 text-brand-600" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">Phone support</h3>
              <a
                className="mt-2 block text-sm text-brand-700 underline decoration-brand-300 underline-offset-4"
                href={contactInfo.phoneHref}
              >
                {contactInfo.phone}
              </a>
              <p className="mt-2 text-sm text-brand-500">Available 7 days a week</p>
            </div>
            <div className="surface-card p-6">
              <Mail className="size-6 text-brand-600" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">Email</h3>
              <a
                className="mt-2 block text-sm text-brand-700 underline decoration-brand-300 underline-offset-4"
                href={`mailto:${contactInfo.email}`}
              >
                {contactInfo.email}
              </a>
              <p className="mt-2 text-sm text-brand-500">Response within one business day</p>
            </div>
            <div className="surface-card p-6">
              <MapPin className="size-6 text-brand-600" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">Visit us</h3>
              <p className="mt-2 text-sm leading-7 text-brand-700">{contactInfo.address}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-brand-500">
                <Clock3 className="size-4" aria-hidden="true" />
                {contactInfo.hours}
              </p>
            </div>
            <div className="rounded-3xl bg-brand-950 p-6 text-white">
              <ShieldCheck className="size-6 text-gold-300" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">Routing details</h3>
              <p className="mt-2 text-sm leading-7 text-brand-100">{contactInfo.routing}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading
            eyebrow="FAQ"
            title="Good questions, clear answers."
            description="A few things people ask before getting started."
          />
          <FaqList items={faqs} />
        </div>
      </section>
    </>
  )
}
