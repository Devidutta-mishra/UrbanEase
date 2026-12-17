export const rupees = (n: number) => `₹${(n || 0).toLocaleString('en-IN')}`
export const date = (ms: number) => ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'U'

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'The email or password is incorrect.',
  'auth/wrong-password': 'The email or password is incorrect.',
  'auth/user-not-found': 'No account exists with this email.',
  'auth/email-already-in-use': 'An account with this email already exists. Please log in instead.',
  'auth/weak-password': 'Please choose a password of at least 6 characters.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'permission-denied': 'You do not have permission to do this.',
  'storage/unauthorized': 'Photo upload was not permitted. Please contact support.',
  'storage/unknown': 'Photo upload is currently unavailable. Please try again later.',
  'storage/retry-limit-exceeded': 'Photo upload is currently unavailable. Please try again later.',
}
export function errorText(e: unknown) {
  const code = (e as { code?: string })?.code ?? ''
  return MESSAGES[code] ?? (e as Error)?.message ?? 'Something went wrong. Please try again.'
}
