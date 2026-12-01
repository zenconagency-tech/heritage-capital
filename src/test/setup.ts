import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import i18n from '../i18n'

Object.defineProperty(window, 'scrollTo', { configurable: true, value: () => {} })

beforeEach(() => {
  localStorage.clear()
})

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
  document.documentElement.lang = ''
  document.documentElement.dir = ''
  delete document.documentElement.dataset.currency
})
