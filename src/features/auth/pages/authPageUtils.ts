import type { KeyboardEvent } from 'react'

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  level: 'weak' | 'fair' | 'good' | 'strong'
  checks: {
    minLength: boolean
    hasLower: boolean
    hasUpper: boolean
    hasNumber: boolean
    hasSymbol: boolean
  }
  isAcceptable: boolean
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Validates that a trimmed email string matches a standard email format.
 */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}

/**
 * Privacy-masks an email address for confirmation screens (e.g. s***************@gmail.com).
 */
export function maskEmail(email?: string): string {
  const trimmed = email?.trim() ?? ''
  const atIndex = trimmed.indexOf('@')
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return 's***************@gmail.com'
  }

  const localPart = trimmed.slice(0, atIndex)
  const domainPart = trimmed.slice(atIndex + 1)
  const firstChar = localPart.charAt(0)
  return `${firstChar}${'*'.repeat(15)}@${domainPart}`
}

/**
 * Evaluates password strength and individual security criteria for SetPasswordPage.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  }

  let rawScore = 0
  if (checks.minLength) rawScore += 1
  if (checks.hasLower && checks.hasUpper) {
    rawScore += 1
  } else if (checks.hasLower || checks.hasUpper) {
    rawScore += 0.5
  }
  if (checks.hasNumber) rawScore += 1
  if (checks.hasSymbol) rawScore += 1
  if (password.length >= 12) rawScore += 0.5

  const clamped = Math.min(4, Math.max(0, Math.round(rawScore))) as 0 | 1 | 2 | 3 | 4

  const levelMap: Record<
    0 | 1 | 2 | 3 | 4,
    { label: string; level: PasswordStrengthResult['level'] }
  > = {
    0: { label: 'ضعيفة جداً', level: 'weak' },
    1: { label: 'ضعيفة', level: 'weak' },
    2: { label: 'مقبولة', level: 'fair' },
    3: { label: 'جيدة', level: 'good' },
    4: { label: 'قوية', level: 'strong' },
  }

  const { label, level } = levelMap[clamped]
  const isAcceptable =
    checks.minLength && (checks.hasLower || checks.hasUpper) && checks.hasNumber

  return {
    score: clamped,
    label,
    level,
    checks,
    isAcceptable,
  }
}

/**
 * Detects whether Caps Lock is active on keyboard input events.
 */
export function isCapsLockActive(event: KeyboardEvent<HTMLInputElement>): boolean {
  return typeof event.getModifierState === 'function' && event.getModifierState('CapsLock')
}

/**
 * Brief delay helper for simulated async transitions until backend wiring is connected.
 */
export function waitBrief(ms = 450): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
