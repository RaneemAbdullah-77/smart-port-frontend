import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton, PasswordInput } from '../components'
import AuthPageShell from './AuthPageShell'
import {
  evaluatePasswordStrength,
  isCapsLockActive,
  waitBrief,
} from './authPageUtils'

function SetPasswordPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const strength = evaluatePasswordStrength(password)
  const hasMismatch = confirmation.length > 0 && password !== confirmation

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!strength.isAcceptable) {
      setErrorMessage(
        'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي على حروف وأرقام.',
      )
      return
    }

    if (password !== confirmation) {
      setErrorMessage('كلمتا المرور غير متطابقتين.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      await waitBrief(450)
      navigate('/reset-password-success', { replace: true })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      title="تعيين كلمة مرور"
      loading={isSubmitting}
      loadingLabel="جاري حفظ كلمة المرور الجديدة..."
    >
      <form className="auth-page__form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <PasswordInput
          label=""
          name="newPassword"
          placeholder="كلمة المرور"
          aria-label="كلمة المرور"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errorMessage) {
              setErrorMessage('')
            }
          }}
          onKeyUp={(event) => setCapsLockOn(isCapsLockActive(event))}
          onKeyDown={(event) => setCapsLockOn(isCapsLockActive(event))}
          containerClassName={
            errorMessage && !strength.isAcceptable ? 'auth-field--has-error' : ''
          }
          disabled={isSubmitting}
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
            if (errorMessage) {
              setErrorMessage('')
            }
          }}
          onKeyUp={(event) => setCapsLockOn(isCapsLockActive(event))}
          onKeyDown={(event) => setCapsLockOn(isCapsLockActive(event))}
          containerClassName={hasMismatch ? 'auth-field--has-error' : ''}
          disabled={isSubmitting}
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
              <span
                className={`auth-page__rule ${
                  strength.checks.minLength ? 'auth-page__rule--met' : ''
                }`.trim()}
              >
                8+ أحرف
              </span>
              <span
                className={`auth-page__rule ${
                  strength.checks.hasLower || strength.checks.hasUpper
                    ? 'auth-page__rule--met'
                    : ''
                }`.trim()}
              >
                حروف
              </span>
              <span
                className={`auth-page__rule ${
                  strength.checks.hasNumber ? 'auth-page__rule--met' : ''
                }`.trim()}
              >
                أرقام
              </span>
              <span
                className={`auth-page__rule ${
                  strength.checks.hasSymbol ? 'auth-page__rule--met' : ''
                }`.trim()}
              >
                رموز خاصة
              </span>
            </div>
          </div>
        )}

        {(hasMismatch || errorMessage) && (
          <AuthAlert type="error">
            {hasMismatch ? 'كلمتا المرور غير متطابقتين.' : errorMessage}
          </AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="submit"
            variant="primary"
            loading={isSubmitting}
          >
            تأكيد
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default SetPasswordPage
