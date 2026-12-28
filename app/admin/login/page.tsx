'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ErrorAlert from '@/components/admin/ErrorAlert'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<{ title: string; message: string; fields: boolean } | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (res.ok) {
        router.replace('/admin')
        return
      }
      if (res.status === 400 || res.status === 401) {
        setError({ title: 'Datos incorrectos', message: 'El email o la contraseña no coinciden. Revisalos e intentá de nuevo.', fields: true })
      } else {
        const data = await res.json().catch(() => ({}))
        setError({ title: 'No pudimos ingresar', message: data.error || 'Hubo un problema con el servidor. Probá de nuevo en un momento.', fields: false })
      }
    } catch {
      setError({ title: 'No pudimos ingresar', message: 'No hay conexión con el servidor. Probá de nuevo en un momento.', fields: false })
    } finally {
      setLoading(false)
    }
  }

  const bad = !!error?.fields

  return (
    <div className="a-login">
      <div className="a-login-left" aria-hidden="false">
        <div className="a-login-blob" style={{ left: -100, top: 600 }}><img src="/brand/admin/login-ellipse-2.svg" alt="" /></div>
        <div className="a-login-blob" style={{ left: 340, top: -140 }}><img src="/brand/admin/login-ellipse-3.svg" alt="" /></div>
        <div className="a-login-art">
          <div className="halo"><img src="/brand/admin/login-ellipse-1.svg" alt="" /></div>
          <img className="aro" src="/brand/admin/login-mascota-aro.png" alt="" />
        </div>
        <h2>Panel de ChillaLabs</h2>
        <p>Editá la web, tus figuras y descuentos.</p>
      </div>

      <div className="a-login-right">
        <form className="a-login-form" onSubmit={handleSubmit} noValidate={false}>
          <div className="a-logo-h">
            <img src="/brand/mascota-mark.png" alt="" />
            <div>
              <b>Chilla<span>Labs</span></b>
              <small>FIGURAS EN RESINA</small>
            </div>
          </div>
          <h1>Ingresá a tu panel</h1>

          {error && <ErrorAlert title={error.title} message={error.message} />}

          <div className="a-field">
            <label htmlFor="a-email">Email</label>
            <input id="a-email" className={`a-input${bad ? ' err' : ''}`} type="email" value={email} autoComplete="username"
              onChange={e => setEmail(e.target.value)} placeholder="admin@chillalabs.com" required autoFocus aria-invalid={bad} />
            {bad && <span className="a-help err">Verificá el email</span>}
          </div>
          <div className="a-field">
            <label htmlFor="a-pass">Contraseña</label>
            <input id="a-pass" className={`a-input${bad ? ' err' : ''}`} type="password" value={password} autoComplete="current-password"
              onChange={e => setPassword(e.target.value)} placeholder="••••••••" required aria-invalid={bad} />
          </div>
          <button className="a-btn a-btn-block" type="submit" disabled={loading} style={{ marginTop: 8 }}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}
