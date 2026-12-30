import ContactoView from '@/components/ContactoView'

export const metadata = {
  title: 'Contacto: pedí tu figura por WhatsApp',
  description: 'Escribinos por WhatsApp o Instagram (@chilla_labs) para pedir tu figura de anime o videojuegos en resina. Respondemos el mismo día, de lunes a sábado.',
  alternates: { canonical: '/contacto' },
}

export default function ContactoPage() {
  return <ContactoView />
}
