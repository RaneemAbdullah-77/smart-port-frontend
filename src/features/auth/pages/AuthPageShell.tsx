import type { ReactNode } from 'react'
import { AuthCard, AuthLoader } from '../components'
import portBg from '../layouts/Background.jpeg'
import './FigmaAuthPages.css'

export type AuthPageShellProps = {
  title: string
  description?: string
  footer?: ReactNode
  children: ReactNode
  loading?: boolean
  loadingLabel?: string
  cardClassName?: string
  ariaLabel?: string
}

/**
 * Shared RTL frosted-glass authentication stage over the Smart Port sunset scene.
 */
function AuthPageShell({
  title,
  description,
  footer,
  children,
  loading = false,
  loadingLabel = 'جاري المعالجة...',
  cardClassName = '',
  ariaLabel,
}: AuthPageShellProps) {
  return (
    <main
      className="auth-page"
      dir="rtl"
      lang="ar"
      style={{ backgroundImage: `url(${portBg})` }}
    >
      <div className="auth-page__backdrop" aria-hidden="true" />
      <div className="auth-page__stage">
        <AuthCard
          title={title}
          description={description}
          footer={footer}
          aria-label={ariaLabel ?? title}
          className={`auth-page__card ${cardClassName}`.trim()}
        >
          {loading && <AuthLoader overlay label={loadingLabel} />}
          {children}
        </AuthCard>
      </div>
    </main>
  )
}

export default AuthPageShell
