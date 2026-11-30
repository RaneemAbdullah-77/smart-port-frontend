import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton, AuthInput } from '../components'
import AuthPageShell from './AuthPageShell'
import { isValidEmail, waitBrief } from './authPageUtils'

function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setErrorMessage('يرجى إدخال البريد الإلكتروني أولاً')
      return
    }

    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage('يرجى إدخال بريد إلكتروني صحيح')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      await waitBrief(450)
      navigate('/check-email', { state: { email: trimmedEmail } })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageShell
      title="استعادة كلمة المرور"
      description={'هل نسيت كلمة المرور؟\nيرجى إدخال البريد الخاص بك لإعادة إنشاء كلمة المرور'}
      loading={isSubmitting}
      loadingLabel="جاري إرسال رابط الاستعادة..."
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
          onChange={(event) => {
            setEmail(event.target.value)
            if (errorMessage) {
              setErrorMessage('')
            }
          }}
          aria-invalid={Boolean(errorMessage)}
          className={errorMessage ? 'auth-input--error' : ''}
          disabled={isSubmitting}
        />

        {errorMessage && <AuthAlert type="error">{errorMessage}</AuthAlert>}

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            onClick={() => navigate('/login')}
            disabled={isSubmitting}
          >
            رجوع
          </AuthButton>
          <AuthButton
            type="submit"
            variant="primary"
            loading={isSubmitting}
          >
            إرسال
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default ForgotPasswordPage
