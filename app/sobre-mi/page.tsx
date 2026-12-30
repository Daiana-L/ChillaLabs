import Link from 'next/link'
import { Star, Gamepad2, Brush, Heart } from 'lucide-react'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import InfoCta from '@/components/InfoCta'
import InstagramBlock from '@/components/InstagramBlock'
import AutoScroll from '@/components/AutoScroll'

export const metadata = {
  title: 'Sobre mí: quién hace las figuras ChillaLabs',
  description: 'Conocé a la persona detrás de ChillaLabs: figuras de anime y videojuegos en resina, hechas y pintadas a mano en Argentina, con mucho cariño por cada pedido.',
  alternates: { canonical: '/sobre-mi' },
}

const BLOCKS = [
  { image: '/sobre-mi/molde.jpg', pos: '50% 18%', alt: 'Figura gris sin pintar sobre una plataforma giratoria, en el taller', eyebrow: 'MOLDES Y RESINA', title: 'Del molde a la resina',
    text: 'Empecé con una impresora 3D y muchas pruebas. Las primeras figuras no salían bien, pero fui aprendiendo hasta pasar a la resina: hoy cada pieza se moldea y se fabrica con mucho más detalle.', tag: 'Impresión 3D + resina' },
  { image: '/sobre-mi/pintado.jpg', pos: '50% 50%', alt: 'Cabeza de una figura recién pintada, sostenida en la mano', eyebrow: 'PINTADO A MANO', title: 'El pintado es donde la figura cobra vida',
    text: 'Después viene el lijado, la imprimación y el pintado a mano con pincel y aerógrafo de cada detalle. Es un trabajo muy manual, pero ahí es donde la figura toma forma.', tag: 'Pincel y aerógrafo' },
  { image: '/sobre-mi/empaque.jpg', pos: '50% 36%', alt: 'Una figura dentro de una ChillaBox negra, con protección interna', eyebrow: 'REVISIÓN Y EMPAQUETADO', title: 'Revisada y empaquetada con cuidado',
    text: 'Antes de salir, reviso cada pieza. Después la envío en una ChillaBox, una caja pensada para que tu figura viaje más segura y llegue como la hice.', tag: 'ChillaBox · envío más seguro' },
]

const LOVE = [
  { Icon: Gamepad2, tone: 'lilac', title: 'Me encantan el anime y los videojuegos', text: 'Hacer figuras de personajes que quiero es una forma de seguir disfrutándolos. Por eso cada pedido me llega como algo que me gusta mucho.' },
  { Icon: Brush, tone: 'mint', title: 'Pintar es mi parte favorita', text: 'Me encanta lo que hago y le pongo mucho entusiasmo a cada detalle: ojos, texturas, sombras. Ahí es donde más disfruto el trabajo.' },
  { Icon: Heart, tone: 'rose', title: 'Gracias por el apoyo', text: 'Estoy muy agradecida con cada persona que confía en ChillaLabs. Su apoyo es lo que hace posible que siga haciendo lo que más me gusta.' },
]

export default function SobreMiPage() {
  return (
    <>
      <section className="i-hero">
        <div className="i-hero-in">
          <div className="i-hero-t">
            <span className="i-badge"><Star size={13} /> Figuras en resina hechas a mano</span>
            <h1>¡Hola, soy Dai!</h1>
            <p>Hago figuras de anime y videojuegos en resina, pintadas a mano y con aerógrafo. Me encantan el anime y los videojuegos, y hacer figuras de personajes que quiero es mi forma de seguir disfrutándolos. Todo lo hago yo en mi taller: moldear, lijar y pintar cada detalle. Es un hobby que con el tiempo se convirtió en ChillaLabs.</p>
            <div className="i-hero-btns">
              <Link href="/catalogo" className="i-btn-white">Ver mis figuras</Link>
              <Link href="/contacto" className="i-btn-ghost"><WhatsAppIcon size={16} /> Contactarme</Link>
            </div>
          </div>
          <div className="i-hero-card">
            <img className="i-hero-photo" src="/brand/dai.png" alt="Dai en su taller con una figura" />
            <div className="i-hero-tag"><b>ChillaLabs</b><span>Figuras en resina</span></div>
          </div>
        </div>
      </section>

      <section className="i-about-wrap">
        <AutoScroll className="i-about s-snap">
        {BLOCKS.map((b, i) => (
          <div className="i-row" key={b.title}>
            <div className="i-visual"><img src={b.image} alt={b.alt} style={{ objectPosition: b.pos }} loading="lazy" /></div>
            <div className="i-row-t">
              <span className="i-eyebrow">{b.eyebrow}</span>
              <h2>{b.title}</h2>
              <p>{b.text}</p>
              <span className="i-tag">{b.tag}</span>
            </div>
          </div>
        ))}
        </AutoScroll>
      </section>

      <section className="i-love-wrap">
        <div className="i-love">
          <h2>Lo que me mueve</h2>
          {LOVE.map(l => (
            <div className="i-love-row" key={l.title}>
              <span className={`i-love-ic ${l.tone}`}><l.Icon size={22} /></span>
              <div><h3>{l.title}</h3><p>{l.text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="i-love-wrap">
        <InstagramBlock eyebrow="Seguinos" title="Apoyanos en Instagram"
          text="Subimos reels, historias y promos con el proceso de cada figura y las novedades del taller. Seguinos y sumate a la comunidad ChillaLabs."
          image="/sobre-mi/instagram.jpg" handle="@chilla_labs" url="https://www.instagram.com/chilla_labs/"
          buttonLabel="Seguinos en Instagram" points={['Reels del proceso', 'Historias del taller', 'Promos y novedades']} />
      </section>

      <InfoCta
        title="¿Querés encargar una figura?"
        text="Si tenés una idea o personaje en mente, escribime y vemos si se puede hacer."
        label="Contactarme"
        href="/contacto"
        whatsapp={false}
      />
    </>
  )
}
