
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthAlert, AuthButton, PasswordInput } from '../components'
import AuthPageShell from './AuthPageShell'
import {
  evaluatePasswordStrength,
  isCapsLockActive,
} from './authPageUtils'
import { useResetPassword } from '../hooks/useResetPassword'

function SetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const token = searchParams.get('token')

  const {
    resetPassword,
    isLoading,
    error,
  } = useResetPassword()

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [validationError, setValidationError] = useState('')

  const strength = evaluatePasswordStrength(password)
  const hasMismatch = confirmation.length > 0 && password !== confirmation

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!token) {
      setValidationError('رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية.')
      return
    }

    if (!strength.isAcceptable) {
      setValidationError(
        'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي على حروف وأرقام.',
      )
      return
    }

    if (password !== confirmation) {
      setValidationError('كلمتا المرور غير متطابقتين.')
      return
    }

    setValidationError('')

    try {
      const response = await resetPassword({
        token,
        newPassword: password,
      })

      if (response.success) {
        navigate('/reset-password-success', { replace: true })
      } else {
        setValidationError(
          response.message || 'تعذر تغيير كلمة المرور.',
        )
      }
    } catch {
      // The hook stores the API error for display.
    }
  }

  return (
    <AuthPageShell
      title="تعيين كلمة مرور"
      loading={isLoading}
      loadingLabel="جاري حفظ كلمة المرور الجديدة..."
    >
      <form
        className="auth-page__form"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <PasswordInput
          label=""
          name="newPassword"
          placeholder="كلمة المرور"
          aria-label="كلمة المرور"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setValidationError('')
          }}
          onKeyUp={(event) => setCapsLockOn(isCapsLockActive(event))}
          onKeyDown={(event) => setCapsLockOn(isCapsLockActive(event))}
          containerClassName={
            validationError && !strength.isAcceptable
              ? 'auth-field--has-error'
              : ''
          }
          disabled={isLoading}
        />

        <PasswordInput
          label=""
          name="confirmPassword"
          placeholder="تأكيد كلمة المرور"
          aria-label="تأكيد كلمة المرور"
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value)
            setValidationError('')
          }}
          onKeyUp={(event) => setCapsLockOn(isCapsLockActive(event))}
          onKeyDown={(event) => setCapsLockOn(isCapsLockActive(event))}
          containerClassName={hasMismatch ? 'auth-field--has-error' : ''}
          disabled={isLoading}
        />

        {capsLockOn && (
          <div className="auth-page__meta-row">
            <span className="auth-page__caps-badge" role="status">
              Caps Lock مفعّل
            </span>
          </div>
        )}

        {password.length > 0 && (
          <div className="auth-page__strength" aria-live="polite">
            <div className="auth-page__strength-head">
              <span>قوة كلمة المرور</span>
              <span>{strength.label}</span>
            </div>

            <div className="auth-page__strength-bars" aria-hidden="true">
              {[1, 2, 3, 4].map((segment) => (
                <span
                  key={segment}
                  className={`auth-page__strength-bar ${
                    strength.score >= segment
                      ? `auth-page__strength-bar--${strength.level}`
                      : ''
                  }`.trim()}
                />
              ))}
            </div>

            <div className="auth-page__strength-rules">
              <span className={`auth-page__rule ${
                strength.checks.minLength ? 'auth-page__rule--met' : ''
              }`.trim()}>
                8+ أحرف
              </span>

              <span className={`auth-page__rule ${
                strength.checks.hasLower || strength.checks.hasUpper
                  ? 'auth-page__rule--met'
                  : ''
              }`.trim()}>
                حروف
              </span>

              <span className={`auth-page__rule ${
                strength.checks.hasNumber ? 'auth-page__rule--met' : ''
              }`.trim()}>
                أرقام
              </span>

              <span className={`auth-page__rule ${
                strength.checks.hasSymbol ? 'auth-page__rule--met' : ''
              }`.trim()}>
                رموز خاصة
              </span>
            </div>
          </div>
        )}

        {(validationError || error) && (
          <AuthAlert type="error">
            {validationError || error?.message}
          </AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="submit"
            variant="primary"
            loading={isLoading}
          >
            تأكيد
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default SetPasswordPage
