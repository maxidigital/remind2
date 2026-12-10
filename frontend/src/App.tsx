import { useEffect, useState } from 'react'
import { fetchMe, logout, type MeResponse } from './api'
import { cachedMe, cacheMe, clearCache } from './cache'
import Login from './Login'
import Home from './Home'
import Breathwork from './Breathwork'
import Menu from './Menu'
import AppSwitcher, { type AppId } from './AppSwitcher'
import { useT } from './i18n'

export default function App() {
  // Con una sesión guardada se entra directo a las notas mientras el servidor
  // la confirma; si ya no vale, se pasa al login.
  const [me, setMe] = useState<MeResponse | null>(cachedMe)
  const [app, setApp] = useState<AppId>('notes')
  // Mientras se graba no se puede salir de las notas: se perdería la grabación.
  const [recording, setRecording] = useState(false)
  const t = useT()

  useEffect(() => {
    fetchMe()
      .then((fresh) => {
        cacheMe(fresh)
        setMe(fresh)
      })
      // Sin conexión se sigue con la sesión guardada, si la hay.
      .catch(() => setMe((prev) => prev ?? { authenticated: false }))
  }, [])

  if (me === null) {
    return <div className="screen-center">{t('app.loading')}</div>
  }

  if (!me.authenticated) {
    return <Login />
  }

  async function handleLogout() {
    await logout()
    clearCache()
    setMe({ authenticated: false })
  }

  const email = me.email ?? ''

  // Las apps son hermanas: comparten el encabezado y cada una dibuja el resto.
  return (
    <div className="app">
      <header className="header">
        <Menu email={email} onLogout={handleLogout} showSpreadsheet={app === 'notes'} disabled={recording} />
        <div className="header-brand" title={email}>
          <img className="header-icon" src="/remind_circle.png" alt="" />
          <img className="header-logo" src="/remind.png" alt="re.mind2" />
        </div>
        <AppSwitcher current={app} onSwitch={setApp} disabled={recording} />
      </header>

      {app === 'notes' ? <Home onRecordingChange={setRecording} /> : <Breathwork />}
    </div>
  )
}
