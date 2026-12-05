const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Where a magic-link email should return.
 * On the public site that is https://jaredaller.com/sundayschool/.
 * On localhost it is the dev origin plus the Vite base (`/sundayschool/`).
 */
export function magicLinkRedirect(origin: string, base: string): string {
  const url = new URL(origin)
  if (LOCAL_HOSTS.has(url.hostname)) {
    const path = base.startsWith('/') ? base : `/${base}`
    return new URL(path, origin).href
  }
  return 'https://jaredaller.com/sundayschool/'
}
