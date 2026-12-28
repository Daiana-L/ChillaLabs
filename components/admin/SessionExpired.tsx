'use client'

export default function SessionExpired({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="a-session" role="alertdialog" aria-labelledby="a-session-title">
      <div className="a-scene" aria-hidden="true">
        <img className="e1" src="/brand/admin/ses-ellipse-1.svg" alt="" />
        <img className="e2" src="/brand/admin/ses-ellipse-2.svg" alt="" />
        <img className="c0" src="/brand/admin/ses-cubo-0.svg" alt="" />
        <img className="c1" src="/brand/admin/ses-cubo-1.svg" alt="" />
        <img className="c2" src="/brand/admin/ses-cubo-2.svg" alt="" />
        <img className="full" src="/brand/admin/ses-chispas.svg" alt="" />
        <img className="masc" src="/brand/mascota-mark.png" alt="" />
        <img className="full" src="/brand/admin/ses-prop.svg" alt="" />
      </div>
      <h2 id="a-session-title">Tu sesión venció</h2>
      <p>Por seguridad cerramos la sesión después de un rato. Ingresá de nuevo para seguir.</p>
      <button type="button" className="a-btn-cta" onClick={onLogin}>Ingresar de nuevo</button>
    </div>
  )
}
