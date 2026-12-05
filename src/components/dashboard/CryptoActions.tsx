import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import { useDashboard } from './context'
import { Modal } from './ui'
import { cn } from './utils'

const inputClass =
  'mt-2 w-full rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm text-brand-950 outline-none transition placeholder:text-brand-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-brand-500 dark:focus:border-brand-400 dark:focus:ring-brand-500/30'

const labelClass = 'text-sm font-semibold text-brand-700 dark:text-slate-200'

function ModalHeader({
  icon,
  title,
  subtitle,
  onClose,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  onClose: () => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-brand-100 px-6 py-5 dark:border-white/10">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-950 text-white dark:bg-white dark:text-brand-950">
          {icon}
        </span>
        <div>
          <h2 className="text-lg font-semibold text-brand-950 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-xs text-brand-500 dark:text-brand-400">{subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="grid size-9 shrink-0 place-items-center rounded-full text-brand-400 transition hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/10 dark:hover:text-white"
        aria-label="Close"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

function SendCryptoScreen({ onClose }: { onClose: () => void }) {
  const { holdings, cryptoSettings, sendCrypto, money, cryptoAmount } = useDashboard()
  const sendable = holdings.filter((holding) => holding.units > 0)
  const [investmentId, setInvestmentId] = useState(sendable[0]?.id ?? '')
  const [address, setAddress] = useState('')
  const [amount, setAmount] = useState('')
  const [memo, setMemo] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<{
    symbol: string
    units: number
    valueUsd: number
    address: string
    network: string
    memo: string
  } | null>(null)

  const selected = sendable.find((holding) => holding.id === investmentId) ?? sendable[0] ?? null
  const amountUnits = Number(amount)
  const estimatedValue =
    selected && Number.isFinite(amountUnits) && amountUnits > 0 ? selected.priceUsd * amountUnits : 0

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!selected) {
      setError('No funded crypto assets are available to send. Buy crypto first.')
      return
    }
    if (!address.trim()) {
      setError('Enter the destination wallet address.')
      return
    }
    if (!Number.isFinite(amountUnits) || amountUnits <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (amountUnits > selected.units) {
      setError('Amount exceeds your available balance.')
      return
    }

    setBusy(true)
    const result = await sendCrypto({
      investmentId: selected.id,
      symbol: selected.symbol,
      address: address.trim(),
      amountUnits,
      memo: memo.trim(),
    })
    setBusy(false)

    if (!result.ok) {
      setError(result.error ?? 'Crypto transfer could not be completed.')
      return
    }
    setReceipt(
      result.transfer ?? {
        symbol: selected.symbol,
        units: amountUnits,
        valueUsd: estimatedValue,
        address: address.trim(),
        network: selected.network,
        memo: memo.trim(),
      },
    )
  }

  if (receipt) {
    return (
      <>
        <ModalHeader
          icon={<CheckCircle2 className="size-5" aria-hidden="true" />}
          title="Transfer submitted"
          subtitle="Your crypto send is on the way."
          onClose={onClose}
        />
        <div className="space-y-5 px-6 py-6">
          <div className="rounded-2xl bg-emerald-50 px-4 py-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p className="font-semibold">
              {cryptoAmount(receipt.units, receipt.symbol)} sent
            </p>
            <p className="mt-1 text-xs opacity-80">Estimated value {money(receipt.valueUsd)}</p>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-brand-500 dark:text-brand-400">Network</dt>
              <dd className="font-semibold text-brand-950 dark:text-white">{receipt.network || '—'}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-brand-500 dark:text-brand-400">Destination</dt>
              <dd className="break-all text-right font-mono text-xs font-semibold text-brand-950 dark:text-white">
                {receipt.address}
              </dd>
            </div>
            {receipt.memo ? (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-brand-500 dark:text-brand-400">Memo</dt>
                <dd className="font-semibold text-brand-950 dark:text-white">{receipt.memo}</dd>
              </div>
            ) : null}
          </dl>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
          >
            Done
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <ModalHeader
        icon={<Send className="size-5" aria-hidden="true" />}
        title="Send crypto"
        subtitle="Transfer an asset from your custody wallet."
        onClose={onClose}
      />
      {!cryptoSettings.sendEnabled ? (
        <div className="space-y-4 px-6 py-6">
          <div className="rounded-2xl bg-amber-50 px-4 py-4 text-sm text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
            Crypto sends are currently paused. Your holdings remain secure and available to receive.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center rounded-xl border border-brand-100 px-5 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 px-6 py-6">
          <label className="block">
            <span className={labelClass}>Asset</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {sendable.map((holding) => (
                <button
                  key={holding.id}
                  type="button"
                  onClick={() => {
                    setInvestmentId(holding.id)
                    setAmount('')
                    setError('')
                  }}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition',
                    selected?.id === holding.id
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                      : 'border-brand-100 text-brand-600 hover:bg-sand-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                  )}
                >
                  <span className="block">{holding.symbol}</span>
                  <span className="mt-0.5 block truncate text-[11px] font-normal opacity-70">{holding.name}</span>
                </button>
              ))}
            </div>
          </label>

          <div className="rounded-xl bg-sand-50 px-3.5 py-3 text-xs text-brand-500 dark:bg-white/5 dark:text-brand-400">
            Available: {selected ? cryptoAmount(selected.units, selected.symbol) : '—'}
            {selected?.network ? ` · ${selected.network}` : ''}
          </div>

          <label className="block">
            <span className={labelClass}>Destination address</span>
            <input
              value={address}
              onChange={(event) => {
                setAddress(event.target.value)
                setError('')
              }}
              placeholder={selected?.network ? `${selected.network} wallet address` : 'Wallet address'}
              autoComplete="off"
              spellCheck={false}
              className={cn(inputClass, 'font-mono text-xs')}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Amount ({selected?.symbol ?? 'units'})</span>
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setError('')
                }}
                placeholder="0.00"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => {
                  if (selected) {
                    setAmount(String(selected.units))
                    setError('')
                  }
                }}
                className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-white/10 dark:text-slate-200"
              >
                Max
              </button>
            </div>
            <span className="mt-1.5 block text-xs text-brand-500 dark:text-brand-400">
              ≈ {money(Number.isFinite(estimatedValue) ? estimatedValue : 0)}
              {cryptoSettings.minSendUsd > 0 ? ` · Minimum ${money(cryptoSettings.minSendUsd)}` : ''}
            </span>
          </label>

          <label className="block">
            <span className={labelClass}>Memo or tag (optional)</span>
            <input
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="For exchanges that require a memo"
              maxLength={120}
              className={inputClass}
            />
          </label>

          <div className="flex items-start gap-2 rounded-xl bg-gold-50 px-3.5 py-3 text-xs text-gold-800 dark:bg-gold-400/10 dark:text-gold-200">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{cryptoSettings.confirmationNote}</span>
          </div>

          {error ? <p className="text-xs font-medium text-rose-500">{error}</p> : null}

          <button
            type="submit"
            disabled={busy || !selected}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
            {busy ? 'Sending…' : `Send ${selected?.symbol ?? 'crypto'}`}
          </button>
        </form>
      )}
    </>
  )
}

function ReceiveCryptoScreen({ onClose }: { onClose: () => void }) {
  const { holdings, cryptoSettings, cryptoAmount } = useDashboard()
  const [investmentId, setInvestmentId] = useState(
    () => (holdings.find((holding) => holding.receiveAddress) ?? holdings[0])?.id ?? '',
  )
  const [copied, setCopied] = useState(false)
  const selected = holdings.find((holding) => holding.id === investmentId) ?? holdings[0] ?? null
  const address = selected?.receiveAddress?.trim() ?? ''

  const copyAddress = async () => {
    if (!address) return
    try {
      await navigator.clipboard?.writeText(address)
    } catch {
      // Clipboard access can be blocked by the browser; the address remains visible.
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      <ModalHeader
        icon={<ArrowDownToLine className="size-5" aria-hidden="true" />}
        title="Receive crypto"
        subtitle="Share your wallet address for an incoming transfer."
        onClose={onClose}
      />
      <div className="space-y-4 px-6 py-6">
        {!cryptoSettings.receiveEnabled ? (
          <div className="rounded-2xl bg-amber-50 px-4 py-4 text-sm text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
            Incoming crypto deposits are currently paused. Contact your advisor before sending funds.
          </div>
        ) : (
          <>
            <label className="block">
              <span className={labelClass}>Asset</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {holdings.map((holding) => (
                  <button
                    key={holding.id}
                    type="button"
                    onClick={() => {
                      setInvestmentId(holding.id)
                      setCopied(false)
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition',
                      selected?.id === holding.id
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-brand-100 text-brand-600 hover:bg-sand-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                    )}
                  >
                    <span className="block">{holding.symbol}</span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal opacity-70">{holding.name}</span>
                  </button>
                ))}
              </div>
            </label>

            {address ? (
              <>
                <div className="rounded-2xl border border-brand-100 bg-sand-50 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-500 dark:text-brand-400">
                      {selected?.network || 'Crypto'} address
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-brand-600 dark:bg-white/10 dark:text-slate-200">
                      <Wallet className="size-3" aria-hidden="true" />
                      {cryptoAmount(selected?.units ?? 0, selected?.symbol)}
                    </span>
                  </div>
                  <p className="mt-3 break-all font-mono text-sm font-semibold text-brand-950 dark:text-white">{address}</p>
                  {selected?.receiveMemo ? (
                    <p className="mt-2 text-xs text-brand-500 dark:text-brand-400">
                      Memo / tag: <span className="font-semibold text-brand-800 dark:text-slate-200">{selected.receiveMemo}</span>
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={copyAddress}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
                  >
                    {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy address'}
                  </button>
                </div>
                <div className="flex items-start gap-2 rounded-xl bg-gold-50 px-3.5 py-3 text-xs text-gold-800 dark:bg-gold-400/10 dark:text-gold-200">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Only send {selected?.symbol} on {selected?.network || 'the stated network'}. Sending another asset or using
                    the wrong network may result in permanent loss.
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-sand-50 px-4 py-4 text-sm text-brand-600 dark:bg-white/5 dark:text-brand-300">
                A receive address has not been configured for this asset yet. Please contact your advisor.
              </div>
            )}
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex w-full items-center justify-center rounded-xl border border-brand-100 px-5 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
        >
          Close
        </button>
      </div>
    </>
  )
}

export function CryptoActions() {
  const { holdings } = useDashboard()
  const [panel, setPanel] = useState<'send' | 'receive' | null>(null)
  const hasSendable = holdings.some((holding) => holding.units > 0)
  const hasReceivable = holdings.some((holding) => holding.receiveAddress)
  const disabledNote =
    holdings.length === 0
      ? 'No crypto assets are assigned yet. Your advisor must add an asset before you can trade, send or receive.'
      : !hasSendable
        ? 'Buy crypto first to enable outgoing transfers.'
        : !hasReceivable
          ? 'A receive address has not been configured yet. Your advisor can add one in the admin panel.'
          : ''

  return (
    <>
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPanel('send')}
            disabled={!hasSendable}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
          >
            <Send className="size-4" aria-hidden="true" />
            Send crypto
          </button>
          <button
            type="button"
            onClick={() => setPanel('receive')}
            disabled={!hasReceivable}
            className="inline-flex items-center gap-2 rounded-xl border border-brand-100 px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <ArrowDownToLine className="size-4" aria-hidden="true" />
            Receive crypto
          </button>
        </div>
        {disabledNote && (
          <p className="max-w-sm text-right text-[11px] leading-relaxed text-brand-400">{disabledNote}</p>
        )}
      </div>

      {panel === 'send' ? (
        <Modal open onClose={() => setPanel(null)} label="Send crypto">
          <SendCryptoScreen onClose={() => setPanel(null)} />
        </Modal>
      ) : null}

      {panel === 'receive' ? (
        <Modal open onClose={() => setPanel(null)} label="Receive crypto">
          <ReceiveCryptoScreen onClose={() => setPanel(null)} />
        </Modal>
      ) : null}
    </>
  )
}
