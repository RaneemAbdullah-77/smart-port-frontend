import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthAlert, AuthButton } from '../components'
import AuthPageShell from './AuthPageShell'

function EmailVerificationResultPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isError = searchParams.get('status') === 'error'

  return (
    <AuthPageShell
      title={isError ? 'تعذر تأكيد البريد الإلكتروني' : 'تم التحقق من البريد الإلكتروني'}
      description={
        isError
          ? 'انتهت صلاحية رابط التحقق أو تم استخدامه مسبقاً'
          : 'يمكنك الآن المتابعة إلى تسجيل الدخول'
      }
    >
      <div className="auth-page__form">
        <AuthAlert type={isError ? 'error' : 'success'}>
          {isError
            ? 'يرجى طلب رابط تحقق جديد أو التواصل مع مسؤول النظام.'
            : 'تم تفعيل بريدك الإلكتروني بنجاح.'}
        </AuthAlert>

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            onClick={() => navigate('/login', { replace: true })}
          >
            {isError ? 'العودة لتسجيل الدخول' : 'تسجيل الدخول'}
          </AuthButton>
        </div>
      </div>
    </AuthPageShell>
  )
}

export default EmailVerificationResultPage
