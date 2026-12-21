import { useEffect } from 'react'

declare global {
  interface Window {
    __yoda?: { license?: string; platform?: number }
    Tawk_API?: unknown
    Tawk_LoadStart?: Date
  }
}

const SCRIPT_ATTR = 'data-livechat-loader'

function hasScript(srcPrefix: string) {
  return Array.from(document.querySelectorAll(`script[${SCRIPT_ATTR}]`)).some((el) =>
    (el as HTMLScriptElement).src.startsWith(srcPrefix),
  )
}

function injectScript(src: string, id: string) {
  if (document.getElementById(id) || hasScript(src)) return
  const s = document.createElement('script')
  s.id = id
  s.async = true
  s.src = src
  s.setAttribute(SCRIPT_ATTR, 'true')
  document.head.appendChild(s)
}

/**
 * Site-wide live chat widget.
 *
 * Supported providers (configure via build-time env vars):
 *  - LenoChat (recommended): set VITE_LENOCHAT_LICENSE to your widget license key.
 *    The loader matches LenoChat's official embed (my-cdn.lenochat.com/lenochat.js).
 *  - Tawk.to: set VITE_TAWK_PROPERTY_ID and VITE_TAWK_WIDGET_ID.
 *  - Generic: set VITE_LIVECHAT_SCRIPT_URL to a full script URL (e.g. Crisp/other).
 *
 * If no value is set, nothing is rendered/loaded.
 */
export function LiveChat() {
  const lenoLicense = (import.meta.env.VITE_LENOCHAT_LICENSE as string | undefined)?.trim()
  const tawkPropertyId = (import.meta.env.VITE_TAWK_PROPERTY_ID as string | undefined)?.trim()
  const tawkWidgetId = (import.meta.env.VITE_TAWK_WIDGET_ID as string | undefined)?.trim()
  const genericScript = (import.meta.env.VITE_LIVECHAT_SCRIPT_URL as string | undefined)?.trim()

  useEffect(() => {
    // LenoChat (primary)
    if (lenoLicense) {
      window.__yoda = window.__yoda || {}
      window.__yoda.license = lenoLicense
      window.__yoda.platform = 20
      const src = `https://my-cdn.lenochat.com/lenochat.js?d=${Math.round(Date.now() / 1000)}`
      injectScript(src, 'lenochat-loader')
      return
    }

    // Tawk.to (responsive, free fallback)
    if (tawkPropertyId && tawkWidgetId) {
      window.Tawk_API = window.Tawk_API || {}
      window.Tawk_LoadStart = new Date()
      const src = `https://embed.tawk.to/${encodeURIComponent(tawkPropertyId)}/${encodeURIComponent(tawkWidgetId)}`
      injectScript(src, 'tawkto-loader')
      return
    }

    // Generic script URL (Crisp or other provider)
    if (genericScript) {
      injectScript(genericScript, 'livechat-generic-loader')
    }
  }, [lenoLicense, tawkPropertyId, tawkWidgetId, genericScript])

  return null
}
