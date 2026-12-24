
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton, AuthInput, PasswordInput } from '../components'
import AuthPageShell from './AuthPageShell'
import { isCapsLockActive, isValidEmail } from './authPageUtils'
import { useLogin } from '../hooks/useLogin'

type LoginLocationState = {
  notice?: string
  email?: string
  from?: {
    pathname?: string
  }
}

function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as LoginLocationState | null

  const { login, isLoading } = useLogin()

  const [email, setEmail] = useState(locationState?.email ?? '')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState(
    locationState?.notice ?? '',
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedEmail = email.trim()

    if (!isValidEmail(trimmedEmail) || password.length < 1) {
      setHasError(true)
      setSuccessMessage('')
      setErrorMessage('يرجى إدخال بريد إلكتروني وكلمة مرور صحيحة')
      return
    }

    setHasError(false)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const response = await login({
        email: trimmedEmail,
        password,
        rememberMe,
      })

      if (!response.success) {
        setErrorMessage(response.message || 'فشل تسجيل الدخول')
        return
      }

      const destination = locationState?.from?.pathname

navigate(destination || '/dashboard', {
  replace: true,
})
    } catch (caughtError) {
      setHasError(true)
      const requestError =
        caughtError instanceof Error ? caughtError.message : ''
      setErrorMessage(
        requestError === 'Network Error'
          ? 'تعذر الاتصال بخادم تسجيل الدخول. تأكد من تشغيل الـ API وإعداد VITE_API_BASE_URL.'
          : requestError ||
              'فشل تسجيل الدخول. يرجى مراجعة بياناتك والمحاولة مرة أخرى.',
      )
    }
  }

  const handleEmailChange = (value: string) => {
    setEmail(value)
    setHasError(false)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    setHasError(false)
    setErrorMessage('')
    setSuccessMessage('')
  }

  return (
    <AuthPageShell
      title="تسجيل الدخول"
      loading={isLoading}
      loadingLabel="جاري التحقق من البيانات..."
    >
      <form
        className="auth-page__form"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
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
          disabled={isLoading}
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
          disabled={isLoading}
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

        <label className="auth-page__remember">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            disabled={isLoading}
          />
          تذكرني
        </label>

        {errorMessage && (
          <AuthAlert type="error">{errorMessage}</AuthAlert>
        )}

        {successMessage && !errorMessage && (
          <AuthAlert type="success">{successMessage}</AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="submit"
            variant="primary"
            loading={isLoading}
          >
            الدخول
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default LoginPage
