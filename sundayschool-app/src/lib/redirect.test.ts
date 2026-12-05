import { describe, expect, it } from 'vitest'
import { magicLinkRedirect } from './redirect'

describe('magic link redirect', () => {
  it('lands on the Sunday School path of the custom domain', () => {
    expect(magicLinkRedirect('https://jaredaller.com', '/sundayschool/')).toBe(
      'https://jaredaller.com/sundayschool/',
    )
  })

  it('uses that same canonical URL from www or the GitHub Pages host', () => {
    expect(magicLinkRedirect('https://www.jaredaller.com', '/sundayschool/')).toBe(
      'https://jaredaller.com/sundayschool/',
    )
    expect(magicLinkRedirect('https://bodyodor.github.io', '/sundayschool/')).toBe(
      'https://jaredaller.com/sundayschool/',
    )
  })

  it('follows the dev server origin and port', () => {
    expect(magicLinkRedirect('http://localhost:5173', '/sundayschool/')).toBe(
      'http://localhost:5173/sundayschool/',
    )
    expect(magicLinkRedirect('http://127.0.0.1:4173', '/sundayschool/')).toBe(
      'http://127.0.0.1:4173/sundayschool/',
    )
  })
})
