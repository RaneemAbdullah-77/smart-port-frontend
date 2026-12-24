import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton } from '../components'
import AuthPageShell from './AuthPageShell'
import { maskEmail } from './authPageUtils'

type CheckEmailLocationState = {
  email?: string
}

const RESEND_COOLDOWN_SECONDS = 30

function CheckEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as CheckEmailLocationState | null
  const maskedEmail = maskEmail(locationState?.email)

  const [cooldown, setCooldown] = useState(0)
  const [resentNotice, setResentNotice] = useState('')

  useEffect(() => {
    if (cooldown <= 0) {
      return
    }

    const timer = window.setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [cooldown])

  const handleResend = () => {
    if (cooldown > 0) {
      return
    }

    setCooldown(RESEND_COOLDOWN_SECONDS)
    setResentNotice('تم إعادة إرسال رسالة التحقق إلى بريدك الإلكتروني بنجاح.')
  }

  return (
    <AuthPageShell title="تفقد بريدك الإلكتروني">
      <div className="auth-page__form">
        <p className="auth-page__message-block">
          لقد تم إرسال بريد خاص إلى بريدك
          <br />
          <span className="auth-page__masked-email" dir="ltr">
            {maskedEmail}
          </span>
          <br />
          لمساعدتك على إنشاء كلمة
          <br />
          مرور جديدة
        </p>

        {resentNotice && <AuthAlert type="info">{resentNotice}</AuthAlert>}

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            onClick={() => navigate('/login')}
          >
            حسناً
          </AuthButton>
        </div>

        <div className="auth-page__subaction">
          <button
            type="button"
            className="auth-page__text-btn"
            onClick={handleResend}
            disabled={cooldown > 0}
          >
            {cooldown > 0
              ? `يمكنك إعادة الإرسال خلال ${cooldown} ثانية`
              : 'لم تصلك الرسالة؟ إعادة الإرسال'}
          </button>
        </div>
      </div>
    </AuthPageShell>
  )
}

export default CheckEmailPage
