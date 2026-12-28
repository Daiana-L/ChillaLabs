import ErrorAlert from './ErrorAlert'

// E3 · "No se pudo guardar" con reintento / descartar.
export default function SaveError({ message, onRetry, onDiscard, retrying }: { message?: string; onRetry: () => void; onDiscard: () => void; retrying?: boolean }) {
  return (
    <ErrorAlert
      title="No se pudo guardar"
      message={message || 'Hubo un error de conexión con el servidor. Tus cambios siguen en pantalla: probá guardar de nuevo.'}
    >
      <button type="button" className="a-btn a-btn-sm" onClick={onRetry} disabled={retrying}>{retrying ? 'Guardando...' : 'Reintentar guardado'}</button>
      <button type="button" className="a-btn-outline a-btn-sm" onClick={onDiscard}>Descartar cambios</button>
    </ErrorAlert>
  )
}
