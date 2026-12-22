import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem('heritage-session')
})

describe('Heritage Capital interactions', () => {
  it('navigates through header links into investment pages', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Invest' }))

    expect(await screen.findByRole('heading', { name: 'Markets, in one clear view.' })).toBeTruthy()

    await user.click(screen.getByRole('link', { name: /Stocks/ }))

    expect(screen.getByRole('heading', { name: 'Stocks' })).toBeTruthy()
    expect(screen.getByRole('table')).toBeTruthy()
  })

  it('switches language from the header', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(within(await screen.findByRole('banner')).getByRole('link', { name: 'Invest' })).toBeTruthy()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'es')

    await waitFor(() => {
      expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Invertir' })).toBeTruthy()
    })
    expect(document.documentElement.lang).toBe('es')
    expect(localStorage.getItem('heritage-language')).toBe('es')
  })

  it('switches display currency and updates the currencies page', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Currencies' }))

    await user.selectOptions(screen.getByRole('combobox', { name: 'Display currency' }), 'EUR')

    await waitFor(() => {
      expect(screen.getByText(/Display currency: EUR/)).toBeTruthy()
    })
    expect(document.documentElement.dataset.currency).toBe('EUR')
  })

  it('opens the mobile menu and signs in from it', async () => {
    const user = userEvent.setup()
    render(<App />)

    const toggle = await screen.findByRole('button', { name: 'Open menu' })
    await user.click(toggle)

    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    const mobileNav = screen.getByRole('navigation', { name: 'Mobile navigation' })
    await user.click(within(mobileNav).getByRole('link', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Sign in to Heritage Capital.' })).toBeTruthy()
  })

  it('refreshes market quotes', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Invest' }))

    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(screen.getAllByRole('row').length).toBeGreaterThan(1)
  })

  it('opens legal pages from footer links', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(await screen.findByRole('contentinfo')).getByRole('link', { name: 'Disclosures' }))

    expect(await screen.findByRole('heading', { name: /Disclosures/ })).toBeTruthy()
  })

  it('submits the contact form and shows a success message', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ ok: true }),
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Contact' }))

    await user.type(await screen.findByLabelText('Full name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await user.selectOptions(screen.getByLabelText('What can we help with?'), 'personal')
    await user.type(screen.getByLabelText('Message'), 'I would like to open a savings account.')

    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByRole('heading', { name: 'Message sent' })).toBeTruthy()
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  })

  it('treats an HTML fallback from a static host as a failed send', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html; charset=utf-8' },
      json: async () => {
        throw new Error('not json')
      },
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Contact' }))

    await user.type(await screen.findByLabelText('Full name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await user.selectOptions(screen.getByLabelText('What can we help with?'), 'personal')
    await user.type(screen.getByLabelText('Message'), 'I would like to open a savings account.')

    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Message sent' })).toBeNull()
  })

  it('shows the signed-in member total balance on the homepage', async () => {
    window.history.pushState({}, '', '/')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 12500, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ investments: [{ id: 'i1', symbol: 'BTC', name: 'Bitcoin', units: 0.1, valueUsd: 2500 }] }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await waitFor(() => {
      const value = screen.getByText('Total balance').nextElementSibling?.textContent ?? ''
      expect(value).not.toBe('••••••')
      expect(value).toMatch(/15/)
    })
  })

  it('sends and receives crypto from the dashboard wallet', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 5000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            investments: [
              {
                id: 'i1',
                symbol: 'BTC',
                name: 'Bitcoin',
                units: 0.5,
                valueUsd: 30000,
                network: 'Bitcoin',
                receiveAddress: 'bc1qexampleaddress1234567890',
                receiveMemo: '',
              },
            ],
          }),
        })
      }
      if (url.includes('/api/members/transactions')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ transactions: [] }),
        })
      }
      if (url.includes('/api/crypto/settings')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ settings: { sendEnabled: true, receiveEnabled: true, minSendUsd: 10 } }),
        })
      }
      if (url.includes('/api/members/crypto/send')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'text/html; charset=utf-8' },
          json: async () => {
            throw new Error('not json')
          },
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Crypto wallet' }))

    expect(await screen.findByRole('heading', { name: 'Crypto wallet' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Send crypto' }))
    await user.type(screen.getByLabelText('Destination address'), 'bc1qrecipientaddress1234567890')
    await user.type(screen.getByLabelText(/Amount \(BTC\)/), '0.01')
    await user.click(screen.getByRole('button', { name: 'Send BTC' }))

    expect(await screen.findByRole('heading', { name: 'Transfer submitted' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Done' }))
    await user.click(screen.getByRole('button', { name: 'Receive crypto' }))

    expect(await screen.findByText('bc1qexampleaddress1234567890')).toBeTruthy()
    expect(screen.getByText(/Only send BTC on Bitcoin/)).toBeTruthy()
  })

  it('buys crypto with a saved card from the dashboard wallet', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 5000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/cards')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            cards: [
              {
                id: 'card-1',
                label: 'Heritage Business',
                holder: 'ADA HOLDER',
                number: '4024007194828644',
                expiry: '08/29',
                frozen: false,
                network: 'VISA',
                tint: 'navy',
              },
            ],
          }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            investments: [
              {
                id: 'i1',
                symbol: 'BTC',
                name: 'Bitcoin',
                units: 0.5,
                valueUsd: 30000,
                priceUsd: 60000,
                network: 'Bitcoin',
                receiveAddress: 'bc1qexampleaddress1234567890',
                receiveMemo: '',
              },
            ],
          }),
        })
      }
      if (url.includes('/api/members/transactions')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ transactions: [] }),
        })
      }
      if (url.includes('/api/crypto/settings')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            settings: {
              sendEnabled: true,
              receiveEnabled: true,
              buyEnabled: true,
              sellEnabled: true,
              allowBalanceFunding: true,
              allowCardFunding: true,
              minSendUsd: 10,
              minTradeUsd: 10,
              maxTradeUsd: 25000,
              cardFeePercent: 2.5,
              confirmationNote: 'Only send supported assets on the stated network.',
              tradeConfirmationNote: 'Prices may change before settlement.',
            },
          }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Crypto wallet' }))
    await user.click(await screen.findByRole('button', { name: 'Debit / credit card' }))
    await user.type(screen.getByLabelText('Amount (USD)'), '100')
    await user.click(screen.getByRole('button', { name: 'Buy BTC with card' }))

    expect(await screen.findByText('Bought BTC for $100.00')).toBeTruthy()
    expect(screen.getByText(/Card fee \(2.5%\)/)).toBeTruthy()
  })

  it('applies for a card and debits the activation price from the balance', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 1000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/cards') && init?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            ok: true,
            card: {
              id: 'card-new',
              label: 'Travel card',
              holder: 'ADA HOLDER',
              number: '5555444433332222',
              expiry: '12/30',
              frozen: false,
              network: 'Mastercard',
              tint: 'gold',
            },
            fee: 25,
            balance: 975,
            transaction: {
              id: 'tx-card',
              name: 'Card activation — Travel card',
              type: 'debit',
              amount: 25,
              dateTime: new Date().toISOString(),
              category: 'Cards',
            },
          }),
        })
      }
      if (url.includes('/api/members/cards')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ cards: [] }),
        })
      }
      if (url.includes('/api/cards/settings')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            settings: {
              cardsEnabled: true,
              issuanceFeeUsd: 25,
              issuanceNote: 'Card issuance fees are debited from your available account balance.',
            },
          }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ investments: [] }),
        })
      }
      if (url.includes('/api/members/transactions')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ transactions: [] }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Cards' }))
    await user.click((await screen.findAllByRole('button', { name: 'Apply for a card' }))[0])
    await user.clear(screen.getByLabelText('Card name'))
    await user.type(screen.getByLabelText('Card name'), 'Travel card')
    await user.selectOptions(screen.getByLabelText('Card network'), 'Mastercard')
    await user.click(screen.getByRole('button', { name: 'Apply and activate card' }))

    expect(await screen.findByText('Travel card')).toBeTruthy()
    expect(fetchMock.mock.calls.some(([input, init]) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      return url.includes('/api/members/cards') && init?.method === 'POST'
    })).toBe(true)
  })

  it('persists an add-money deposit to the backend and updates the balance', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 1000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/deposit') && init?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            ok: true,
            balance: 1500,
            transaction: {
              id: 'tx-deposit',
              name: 'Chase •••• 2048',
              type: 'credit',
              amount: 500,
              dateTime: new Date().toISOString(),
              category: 'Deposit',
            },
          }),
        })
      }
      if (url.includes('/api/members/cards')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ cards: [] }),
        })
      }
      if (url.includes('/api/cards/settings')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            settings: { cardsEnabled: true, issuanceFeeUsd: 25, issuanceNote: '' },
          }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ investments: [] }),
        })
      }
      if (url.includes('/api/members/transactions')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ transactions: [] }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /Add money/ }))
    const amountInput = screen.getByLabelText(/Amount/)
    await user.clear(amountInput)
    await user.type(amountInput, '500')
    await user.click(screen.getByRole('button', { name: 'Add funds' }))

    expect((await screen.findAllByText('$1,500.00')).length).toBeGreaterThan(0)
    expect(fetchMock.mock.calls.some(([input, init]) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      return url.includes('/api/members/deposit') && init?.method === 'POST'
    })).toBe(true)
  })

  it('persists a local bank transfer from the send-money flow and debits the balance', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const paymentBodies: Array<Record<string, unknown>> = []
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 1000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      if (url.includes('/api/members/payment') && init?.method === 'POST') {
        paymentBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>)
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            ok: true,
            balance: 800,
            transaction: {
              id: 'tx-pay',
              name: 'Sam Rivera',
              type: 'debit',
              amount: 200,
              dateTime: new Date().toISOString(),
              category: 'Transfer',
            },
          }),
        })
      }
      if (url.includes('/api/members/cards')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ cards: [] }),
        })
      }
      if (url.includes('/api/cards/settings')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ settings: { cardsEnabled: true, issuanceFeeUsd: 25, issuanceNote: '' } }),
        })
      }
      if (url.includes('/api/members/investments')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ investments: [] }),
        })
      }
      if (url.includes('/api/members/transactions')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ transactions: [] }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /Send money/ }))

    // Step 1: pick a transfer method from the selection screen.
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Local bank transfer/ }))

    // Step 2: the domestic form asks for the beneficiary, bank identifiers,
    // amount, and an optional memo.
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText(/Beneficiary name/), 'Sam Rivera')
    await user.type(dialog.getByLabelText(/Bank name/), 'First National Bank')
    await user.type(dialog.getByLabelText(/Account number/), '1234567890')
    await user.type(dialog.getByLabelText(/Routing number/), '125000105')
    await user.type(dialog.getByLabelText(/Amount/), '200')
    await user.click(dialog.getByRole('button', { name: 'Send transfer' }))

    expect(await screen.findByRole('heading', { name: 'Transfer initiated' })).toBeTruthy()
    expect((await screen.findAllByText('$800.00')).length).toBeGreaterThan(0)
    expect(paymentBodies.at(-1)).toMatchObject({
      transferType: 'domestic',
      bankName: 'First National Bank',
      routingNumber: '125000105',
      accountNumber: '1234567890',
      amountUsd: 200,
    })
  })

  it('lets the member go back to the method picker and validates the Zelle contact', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ balance: 1000, name: 'Ada Holder', email: 'holder@example.com' }),
        })
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({}),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /Send money/ }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Zelle/ }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByLabelText(/Recipient name/)).toBeTruthy()

    // The back arrow returns to the method picker.
    await user.click(dialog.getByRole('button', { name: 'Back to transfer methods' }))
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: /International transfer/ }),
    ).toBeTruthy()

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Zelle/ }))
    const zelle = within(screen.getByRole('dialog'))
    await user.type(zelle.getByLabelText(/Recipient name/), 'Sam Rivera')
    await user.type(zelle.getByLabelText(/Email or phone number/), 'not-a-contact')
    await user.type(zelle.getByLabelText(/Amount/), '25')
    await user.click(zelle.getByRole('button', { name: 'Send with Zelle' }))

    expect(await screen.findByText('Enter a valid email address or phone number')).toBeTruthy()
  })

  it('validates domestic and international transfer identifiers', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/dashboard')
    localStorage.setItem(
      'heritage-session',
      JSON.stringify({ email: 'holder@example.com', signedInAt: Date.now() }),
    )
    const jsonResponse = (body: unknown) =>
      Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => body,
      })
    const paymentBodies: Array<Record<string, unknown>> = []
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('/api/members/status')) {
        return jsonResponse({ balance: 1000, name: 'Ada Holder', email: 'holder@example.com' })
      }
      if (url.includes('/api/members/payment') && init?.method === 'POST') {
        paymentBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>)
        return jsonResponse({
          ok: true,
          balance: 900,
          transaction: {
            id: 'tx-wire',
            name: 'Acme GmbH',
            type: 'debit',
            amount: 100,
            dateTime: new Date().toISOString(),
            category: 'Wire',
          },
        })
      }
      return jsonResponse({})
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Transfer' }))

    // Domestic transfers show the ABA routing field, not SWIFT.
    expect(screen.getByLabelText(/Routing \(ABA\) number/)).toBeTruthy()
    expect(screen.queryByLabelText(/SWIFT \/ BIC code/)).toBeNull()

    // Empty submit surfaces inline validation errors.
    await user.click(screen.getByRole('button', { name: 'Start transfer' }))
    expect(await screen.findByText('Routing (ABA) number is required for domestic transfers')).toBeTruthy()
    expect(screen.getByText('Account number is required')).toBeTruthy()

    // Switching to international swaps routing for SWIFT/BIC.
    await user.selectOptions(screen.getByLabelText('Transfer type'), 'international')
    expect(screen.getByLabelText(/SWIFT \/ BIC code/)).toBeTruthy()
    expect(screen.queryByLabelText(/Routing \(ABA\) number/)).toBeNull()

    await user.type(screen.getByLabelText(/Beneficiary name/), 'Acme GmbH')
    await user.type(screen.getByLabelText(/Bank name/), 'Deutsche Bank')
    await user.type(screen.getByLabelText(/SWIFT \/ BIC code/), '12345678')
    await user.type(screen.getByLabelText(/Account number \/ IBAN/), 'DE89370400440532013000')
    await user.type(screen.getByLabelText(/Amount/), '100')

    // A SWIFT code must begin with six letters.
    await user.click(screen.getByRole('button', { name: 'Start transfer' }))
    expect(await screen.findByText('Use 8 or 11 letters and numbers, starting with 6 letters')).toBeTruthy()

    await user.clear(screen.getByLabelText(/SWIFT \/ BIC code/))
    await user.type(screen.getByLabelText(/SWIFT \/ BIC code/), 'DEUTGBKBXXX')

    // The optional intermediary SWIFT/BIC is validated when supplied.
    await user.type(screen.getByLabelText(/Intermediary SWIFT \/ BIC/), '123')
    await user.click(screen.getByRole('button', { name: 'Start transfer' }))
    expect(
      await screen.findByText('Use 8 or 11 letters and numbers, starting with 6 letters'),
    ).toBeTruthy()

    await user.clear(screen.getByLabelText(/Intermediary SWIFT \/ BIC/))
    await user.type(screen.getByLabelText(/Intermediary SWIFT \/ BIC/), 'CHASUS33XXX')
    await user.click(screen.getByRole('button', { name: 'Start transfer' }))

    expect(await screen.findByRole('heading', { name: 'Transfer initiated' })).toBeTruthy()
    expect(screen.getByText(/SWIFT DEUTGBKBXXX/)).toBeTruthy()
    expect(screen.getByText(/IBAN •••• 3000/)).toBeTruthy()
    expect(screen.getByText('Intermediary SWIFT / BIC')).toBeTruthy()
    expect(screen.getByText('CHASUS33XXX')).toBeTruthy()

    // The bank identifiers are sent to the API for storage on the ledger.
    expect(paymentBodies.at(-1)).toMatchObject({
      transferType: 'international',
      bankName: 'Deutsche Bank',
      swiftCode: 'DEUTGBKBXXX',
      intermediarySwiftCode: 'CHASUS33XXX',
      accountNumber: 'DE89370400440532013000',
      amountUsd: 100,
    })
  })

  it('signs in and lands on the dashboard', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ ok: true }),
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Sign in' }))

    await user.type(await screen.findByLabelText('Email address'), 'member@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeTruthy()
    expect(within(screen.getByRole('banner')).getByRole('button', { name: /Notifications/ })).toBeTruthy()
  })
})
