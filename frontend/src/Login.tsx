import { useT } from './i18n'

export default function Login() {
  const t = useT()
  return (
    <div className="screen-center login">
      <h1>re.mind2</h1>
      <p>{t('login.tagline')}</p>
      <a href="/login" className="btn btn-primary">
        {t('login.signIn')}
      </a>
    </div>
  )
}
