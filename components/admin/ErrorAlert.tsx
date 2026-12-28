export default function ErrorAlert({ title, message, children, role = 'alert' }: { title: string; message: string; children?: React.ReactNode; role?: string }) {
  return (
    <div className="a-alert" role={role}>
      <img src="/brand/admin/icon-xc.svg" alt="" width={20} height={20} />
      <div>
        <b>{title}</b>
        <p>{message}</p>
        {children && <div className="a-alert-actions">{children}</div>}
      </div>
    </div>
  )
}
