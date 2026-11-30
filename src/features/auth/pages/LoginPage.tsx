import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AuthAlert, AuthButton, AuthInput, PasswordInput } from '../components'
import AuthPageShell from './AuthPageShell'
import { isCapsLockActive, isValidEmail, waitBrief } from './authPageUtils'

type LoginLocationState = {
  notice?: string
  email?: string
}

function LoginPage() {
  const location = useLocation()
  const locationState = location.state as LoginLocationState | null

  const [email, setEmail] = useState(locationState?.email ?? '')
  const [password, setPassword] = useState('')
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState(locationState?.notice ?? '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleEmailChange = (value: string) => {
    setEmail(value)
    if (hasError) {
      setHasError(false)
      setErrorMessage('')
    }
    if (successMessage) {
      setSuccessMessage('')
    }
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    if (hasError) {
      setHasError(false)
      setErrorMessage('')
    }
    if (successMessage) {
      setSuccessMessage('')
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedEmail = email.trim()

    if (!isValidEmail(trimmedEmail) || password.length < 6) {
      setHasError(true)
      setSuccessMessage('')
      setErrorMessage('البريد الإلكتروني أو كلمة المرور غير صحيحة')
      return
    }

    setIsSubmitting(true)
    setHasError(false)
    setErrorMessage('')

    try {
      await waitBrief(450)
      setSuccessMessage('تم التحقق من بيانات الدخول بنجاح')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      title="تسجيل الدخول"
      loading={isSubmitting}
      loadingLabel="جاري التحقق من البيانات..."
    >
      <form className="auth-page__form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <AuthInput
          type="email"
          name="email"
          placeholder="البريد الإلكترونى"
          aria-label="البريد الإلكترونى"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => handleEmailChange(event.target.value)}
          aria-invalid={hasError}
          className={hasError ? 'auth-input--error' : ''}
          disabled={isSubmitting}
        />

        <PasswordInput
          label=""
          name="password"
          placeholder="كلمة المرور"
          aria-label="كلمة المرور"
          autoComplete="current-password"
          value={password}
          onChange={(event) => handlePasswordChange(event.target.value)}
          onKeyUp={(event) => setCapsLockOn(isCapsLockActive(event))}
          onKeyDown={(event) => setCapsLockOn(isCapsLockActive(event))}
          containerClassName={hasError ? 'auth-field--has-error' : ''}
          disabled={isSubmitting}
        />

        <div className="auth-page__meta-row">
          <Link className="auth-page__link" to="/forgot-password">
            هل نسيت كلمة المرور؟
          </Link>
          {capsLockOn && (
            <span className="auth-page__caps-badge" role="status">
              Caps Lock مفعّل
            </span>
          )}
        </div>

        {errorMessage && <AuthAlert type="error">{errorMessage}</AuthAlert>}
        {successMessage && !errorMessage && (
          <AuthAlert type="success">{successMessage}</AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="submit"
            variant="primary"
            loading={isSubmitting}
          >
            الدخول
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default LoginPage
