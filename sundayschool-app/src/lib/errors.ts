export const NOT_ON_LIST =
  "That email isn't on the teacher list, or it hasn't been invited yet. Ask an admin to add you, then try again."

export function friendlySignInError(error: { message?: string; code?: string }): string {
  const code = (error.code ?? '').toLowerCase()
  const message = (error.message ?? '').toLowerCase()

  if (message.includes('failed to fetch') || message.includes('network')) {
    return "We couldn't reach the sign-in service. Check your connection and try again."
  }
  if (
    code.includes('rate') ||
    message.includes('rate limit') ||
    message.includes('only request this') ||
    message.includes('security purposes')
  ) {
    return 'Please wait a minute, then ask for another link.'
  }
  if (
    code === 'otp_disabled' ||
    code === 'user_not_found' ||
    code === 'signup_disabled' ||
    message.includes('signups not allowed') ||
    message.includes('user not found')
  ) {
    return NOT_ON_LIST
  }
  if (
    code === 'email_address_invalid' ||
    code === 'validation_failed' ||
    (message.includes('invalid') && message.includes('email'))
  ) {
    return "That email address doesn't look complete. Check it and try again."
  }
  if (message.includes('disabled')) {
    return "Email sign-in isn't available right now. Please tell an admin."
  }
  return "We couldn't send the link. Wait a minute and try again."
}

export function friendlyDbError(error: { message?: string; code?: string }): string {
  const code = error.code ?? ''
  const message = (error.message ?? '').toLowerCase()
  if (code === '23505' || message.includes('duplicate key') || message.includes('unique')) {
    return 'That class already has this Sunday on the schedule.'
  }
  if (code === '42501' || message.includes('row-level security') || message.includes('permission denied')) {
    return "You don't have permission to change that."
  }
  if (message.includes('only admins can change')) {
    return 'Only an admin can change the date or the class.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return "We couldn't reach the schedule. Check your connection and try again."
  }
  return "That didn't save. Please try again."
}

export function friendlyLoadError(error: { message?: string; code?: string }): string {
  const message = (error.message ?? '').toLowerCase()
  if (message.includes('failed to fetch') || message.includes('network')) {
    return "We couldn't load the schedule. Check your connection and try again."
  }
  if ((error.code ?? '') === '42501' || message.includes('permission denied') || message.includes('jwt')) {
    return "Your sign-in didn't open the schedule. Sign out and use the email link again."
  }
  return "We couldn't load the schedule. Please try again."
}

export function authErrorFromUrl(): string | null {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const query = new URLSearchParams(window.location.search)
  if (!hash.get('error') && !query.get('error') && !hash.get('error_description') && !query.get('error_description')) {
    return null
  }
  return 'That sign-in link has expired or was already used. Enter your email and we will send a new one.'
}

export function cleanAuthErrorFromUrl(): void {
  const url = new URL(window.location.href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const hasError = url.searchParams.has('error') || hash.has('error')
  if (!hasError) return
  url.searchParams.delete('error')
  url.searchParams.delete('error_code')
  url.searchParams.delete('error_description')
  hash.delete('error')
  hash.delete('error_code')
  hash.delete('error_description')
  const nextHash = hash.toString()
  const next = `${url.pathname}${url.search}${nextHash ? `#${nextHash}` : ''}`
  window.history.replaceState({}, '', next)
}
