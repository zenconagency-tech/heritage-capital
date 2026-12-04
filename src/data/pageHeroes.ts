export type PageHeroImage = {
  srcBase: string
  width: number
  height: number
  maxWidth: number
  priority?: boolean
  objectPosition?: string
}

export const pageHeroes = {
  personal: {
    srcBase: 'hero-personal',
    width: 5204,
    height: 3579,
    maxWidth: 2560,
    priority: true,
  },
  business: {
    srcBase: 'hero-business',
    width: 1920,
    height: 1600,
    maxWidth: 1920,
    priority: true,
  },
  loans: {
    srcBase: 'hero-loans',
    width: 5000,
    height: 5000,
    maxWidth: 2560,
    priority: true,
  },
  investments: {
    srcBase: 'hero-investments',
    width: 1920,
    height: 1200,
    maxWidth: 1920,
    priority: true,
  },
  wealth: {
    srcBase: 'hero-wealth',
    width: 1920,
    height: 1020,
    maxWidth: 1920,
    priority: true,
  },
  currencies: {
    srcBase: 'hero-currencies',
    width: 4513,
    height: 3009,
    maxWidth: 2560,
    priority: true,
  },
  about: {
    srcBase: 'hero-about',
    width: 5824,
    height: 3264,
    maxWidth: 2560,
    priority: true,
  },
  contact: {
    srcBase: 'hero-contact',
    width: 4224,
    height: 2304,
    maxWidth: 2560,
    priority: true,
  },
  openAccount: {
    srcBase: 'hero-open-account',
    width: 6240,
    height: 3120,
    maxWidth: 2560,
    priority: true,
  },
  signIn: {
    srcBase: 'hero-sign-in',
    width: 6240,
    height: 4160,
    maxWidth: 2560,
    priority: true,
  },
} satisfies Record<string, PageHeroImage>
