import { useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton } from '../components'
import AuthPageShell from './AuthPageShell'

function ResetPasswordSuccessPage() {
  const navigate = useNavigate()

  return (
    <AuthPageShell
      title="تمت العملية بنجاح"
      description="تم تحديث كلمة المرور الخاصة بحسابك بأمان"
    >
      <div className="auth-page__form">
        <AuthAlert type="success">
          يمكنك الآن استخدام كلمة المرور الجديدة لتسجيل الدخول إلى حسابك.
        </AuthAlert>

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            onClick={() => navigate('/login', { replace: true })}
          >
            تسجيل الدخول
          </AuthButton>
        </div>
      </div>
    </AuthPageShell>
  )
}

export default ResetPasswordSuccessPage
