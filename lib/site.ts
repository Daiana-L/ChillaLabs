// Tipos y contenido por defecto del sitio editable (seguro para cliente y servidor).

export interface ActionButton {
  label: string
  kind: 'link' | 'whatsapp'
  href?: string      // kind = link: "/catalogo" o "https://..."
  message?: string   // kind = whatsapp: mensaje inicial
  style: 'primary' | 'outline' | 'whatsapp' | 'light'
}

export const ICON_NAMES = [
  'box', 'layers', 'spray', 'brush', 'message', 'wallet', 'package',
  'star', 'heart', 'truck', 'shield', 'sparkles', 'clock', 'check',
] as const
export type IconName = typeof ICON_NAMES[number]

interface Base { id: string; visible: boolean }

export interface HeroSection extends Base {
  type: 'hero'
  eyebrow: string; title: string; text: string
  image?: string
  buttons: ActionButton[]
  highlights: { title: string; text: string }[]
  /** Segundo banner: rota con la portada (si no está guardado, se usa el de por defecto). */
  promo?: HeroPromo
  /** Tercer banner: seguinos en Instagram (si no está guardado, se usa el de por defecto). */
  social?: HeroSocial
}
export interface HeroSocial {
  enabled: boolean
  eyebrow: string; title: string; text: string
  image?: string
  handle: string; url: string; buttonLabel: string
  points: string[]
}
export const DEFAULT_HERO_SOCIAL: HeroSocial = {
  enabled: true,
  eyebrow: 'Seguinos',
  title: 'Seguinos en\nInstagram',
  text: 'Mirá cómo hacemos cada figura, del molde al pintado, y enterate primero de las novedades y las promos.',
  image: '/brand/dai-banner.jpg',
  handle: '@chilla_labs',
  url: 'https://www.instagram.com/chilla_labs/',
  buttonLabel: 'Seguinos en Instagram',
  points: ['Reels del proceso', 'Historias del taller', 'Promos y novedades'],
}
export interface HeroPromo {
  enabled: boolean
  eyebrow: string; title: string; text: string
  points?: { title: string; text: string }[]
  options: { title: string; text: string; kind?: 'single' | 'split' | 'cuotas' }[]   // 'cuotas' solo se muestra si las 3 cuotas están activadas
  buttons: ActionButton[]
}
export const DEFAULT_HERO_PROMO: HeroPromo = {
  enabled: true,
  eyebrow: 'Elegí cómo pagar',
  title: 'Pedí tu figura\ncomo más te convenga',
  text: 'Pagás **todo junto**, en **2 pagos** con una seña del 50 % o en **3 cuotas** con tarjeta de crédito.',
  options: [
    { kind: 'single', title: '1 pago', text: 'Abonás el total y empezamos tu figura.' },
    { kind: 'split', title: '2 pagos', text: 'Seña del 50 % para empezar y el resto al terminar.' },
    { kind: 'cuotas', title: '3 cuotas', text: 'Con tarjeta de crédito Visa o Mastercard, pagando con QR.' },
  ],
  points: [
    { title: '3', text: 'Formas de pago' },
    { title: '50 %', text: 'Seña inicial' },
    { title: 'WhatsApp', text: 'Sin pagar en la web' },
  ],
  buttons: [
    { label: 'Elegir mi figura', kind: 'link', href: '/catalogo', style: 'primary' },
    { label: 'Consultar por WhatsApp', kind: 'whatsapp', message: '', style: 'whatsapp' },
  ],
}
export interface BannerSection extends Base {
  type: 'banner'
  image?: string; title: string; text: string
  align: 'left' | 'center'
  buttons: ActionButton[]
}
export interface CarouselSlide { id: string; image?: string; title: string; text: string; buttons: ActionButton[] }
export interface CarouselSection extends Base {
  type: 'carousel'
  autoplay: boolean
  slides: CarouselSlide[]
}
export interface ImageTextSection extends Base {
  type: 'imageText'
  image?: string; imageSide: 'left' | 'right'; tinted: boolean
  eyebrow: string; title: string; text: string
  buttons: ActionButton[]
}
export interface ProductsSection extends Base {
  type: 'products'
  eyebrow: string; title: string; subtitle: string
  limit: number
  variant?: 'default' | 'shelf' | 'cuotas'   // 'shelf' = vitrina dentro de una tarjeta; 'cuotas' = tarjeta violeta con el valor de cada cuota
  category?: string               // si se completa, solo muestra figuras de esa categoría
  series?: string                 // si se completa, solo muestra figuras de esa serie o juego
  productIds?: number[]           // si se eligen figuras a mano, se muestran estas (en este orden) y se ignoran categoría, serie y cantidad
  newestFirst?: boolean           // sin figuras elegidas: mostrar primero las últimas que se cargaron (por defecto, las primeras)
  align?: 'left' | 'right'        // en la vitrina: encabezado a la izquierda (por defecto) o a la derecha
  buttons: ActionButton[]
}
export interface StepsSection extends Base {
  type: 'steps'
  eyebrow: string; title: string; subtitle: string
  tinted: boolean
  items: { icon: IconName; title: string; text: string }[]
}
export interface CtaSection extends Base {
  type: 'cta'
  title: string; text: string
  buttons: ActionButton[]
}
export interface InstagramSection extends Base {
  type: 'instagram'
  eyebrow: string; title: string; text: string
  image?: string
  handle: string; url: string; buttonLabel: string
  points: string[]
}
export interface TextSection extends Base {
  type: 'text'
  eyebrow: string; title: string; text: string
  center: boolean
}
export interface GalleryItem { id: string; image?: string; caption: string; ratio?: number } // ratio = ancho/alto (opcional; si falta se mide al cargar)
export interface GallerySection extends Base {
  type: 'gallery'
  eyebrow: string; title: string; subtitle: string
  items: GalleryItem[]            // collage sin recortes: cada foto conserva su proporción
  buttons: ActionButton[]
}
export interface ReviewsSection extends Base {
  type: 'reviews'
  eyebrow: string; title: string; subtitle: string
  limit: number                   // cuántas opiniones mostrar (las más nuevas)
  buttons: ActionButton[]
}

export type Section =
  | HeroSection | BannerSection | CarouselSection | ImageTextSection
  | ProductsSection | StepsSection | CtaSection | TextSection | GallerySection | InstagramSection | ReviewsSection

export interface SiteSettings {
  siteName: string
  logoUrl: string
  footerText: string
  announcement: { enabled: boolean; text: string; href: string }
  /** Pago completo en 3 cuotas con tarjeta (Nave). `rate` = tasa total que descuenta Nave, en %. */
  cuotas: { enabled: boolean; rate: number }
  /** Marca interna: la sección de reseñas ya se sumó a la portada guardada (si la borrás, no vuelve). */
  reviewsSection?: boolean
}
export interface SiteContent { settings: SiteSettings; home: Section[] }

export interface Discount {
  id: string
  code: string
  percent: number
  active: boolean
  expiresAt?: string // YYYY-MM-DD, vacío = sin vencimiento
  note?: string
}

export const SECTION_LABELS: Record<Section['type'], string> = {
  hero: 'Portada (hero)',
  banner: 'Banner con imagen',
  carousel: 'Carrusel',
  imageText: 'Foto + texto',
  products: 'Figuras del catálogo',
  steps: 'Tarjetas / pasos',
  gallery: 'Galería / collage de trabajos',
  instagram: 'Apoyanos en Instagram',
  reviews: 'Reseñas de clientes',
  cta: 'Llamado a la acción',
  text: 'Texto',
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export const newButton = (over: Partial<ActionButton> = {}): ActionButton =>
  ({ label: 'Ver más', kind: 'link', href: '/catalogo', style: 'primary', ...over })

const DEFAULT_REVIEWS = {
  eyebrow: 'Clientes felices', title: 'Lo que dicen de sus figuras',
  subtitle: 'Opiniones reales de quienes ya recibieron su pedido.',
  limit: 6,
  buttons: [{ label: 'Dejar mi opinión', kind: 'link', href: '/opinar', style: 'outline' }] as ActionButton[],
}

export function newSection(type: Section['type']): Section {
  const id = uid()
  switch (type) {
    case 'hero': return { id, type, visible: true, eyebrow: 'Subtítulo corto', title: 'Título principal', text: 'Descripción de la portada.', buttons: [newButton({ label: 'Ver catálogo' })], highlights: [] }
    case 'banner': return { id, type, visible: true, title: 'Título del banner', text: '', align: 'left', buttons: [] }
    case 'carousel': return { id, type, visible: true, autoplay: true, slides: [{ id: uid(), title: 'Primera diapositiva', text: '', buttons: [] }] }
    case 'imageText': return { id, type, visible: true, imageSide: 'left', tinted: false, eyebrow: '', title: 'Título', text: 'Texto de la sección.', buttons: [] }
    case 'products': return { id, type, visible: true, eyebrow: 'Catálogo', title: 'Mis figuras', subtitle: '', limit: 4, buttons: [newButton({ label: 'Ver todo el catálogo', style: 'outline' })] }
    case 'steps': return { id, type, visible: true, eyebrow: '', title: 'Título', subtitle: '', tinted: false, items: [{ icon: 'star', title: 'Primer punto', text: 'Descripción.' }] }
    case 'gallery': return { id, type, visible: true, eyebrow: 'A pedido', title: 'Trabajos realizados', subtitle: '', items: [{ id: uid(), caption: '' }], buttons: [] }
    case 'instagram': return { id, type, visible: true, eyebrow: 'Seguinos', title: 'Apoyanos en Instagram', text: 'Subimos reels, historias y promos.', handle: '@chilla_labs', url: 'https://www.instagram.com/chilla_labs/', buttonLabel: 'Seguinos en Instagram', points: ['Reels', 'Historias', 'Promos'] }
    case 'cta': return { id, type, visible: true, title: '¿Tenés una idea?', text: 'Escribime por WhatsApp.', buttons: [newButton({ label: 'Escribime por WhatsApp', kind: 'whatsapp', style: 'whatsapp', message: '' })] }
    case 'reviews': return { id, type, visible: true, ...DEFAULT_REVIEWS, buttons: DEFAULT_REVIEWS.buttons.map(b => ({ ...b })) }
    case 'text': return { id, type, visible: true, eyebrow: '', title: 'Título', text: 'Texto.', center: false }
  }
}

export const DEFAULT_CONTENT: SiteContent = {
  settings: {
    siteName: 'ChillaLabs',
    logoUrl: '/chilla-logo.png',
    footerText: 'Figuras a pedido en resina, pintadas a mano y con aerógrafo. Hechas en Argentina, una por una, de anime y videojuegos.',
    announcement: { enabled: false, text: '', href: '' },
    cuotas: { enabled: true, rate: 12.78 },
    reviewsSection: true,
  },
  home: [
    {
      id: 'hero', type: 'hero', visible: true,
      eyebrow: 'Pintadas a mano · A pedido',
      title: 'Figuras de anime y gaming\nhechas a mano en resina',
      text: 'Elegí tu personaje favorito y lo fabricamos para vos en resina, pintado a mano y con aerógrafo. Pedís por WhatsApp, sin pagar en la web.',
      buttons: [
        { label: 'Ver figuras', kind: 'link', href: '/catalogo', style: 'primary' },
        { label: 'Pedir por WhatsApp', kind: 'whatsapp', message: '', style: 'whatsapp' },
      ],
      highlights: [
        { title: '100%', text: 'Resina' },
        { title: 'A mano', text: 'Pintadas' },
        { title: 'Únicas', text: 'Cada pieza' },
      ],
    },
    {
      id: 'productos', type: 'products', visible: true,
      eyebrow: 'Colección destacada', title: 'Figuras más populares',
      subtitle: 'Las piezas más pedidas, hechas una por una.',
      limit: 6,
      buttons: [{ label: 'Ver todo el catálogo', kind: 'link', href: '/catalogo', style: 'outline' }],
    },
    {
      id: 'cuotas', type: 'products', visible: true, variant: 'cuotas',
      eyebrow: 'Tarjeta de crédito', title: 'Llevátela en 3 cuotas',
      subtitle: 'Con Visa o Mastercard, pagando con QR. Empiezo a fabricar tu figura apenas se acredita.',
      limit: 4,
      buttons: [{ label: 'Ver todos', kind: 'link', href: '/catalogo?pago=cuotas', style: 'outline' }],
    },
    {
      id: 'videojuegos', type: 'products', visible: true, variant: 'shelf', category: 'Videojuegos',
      eyebrow: '', title: 'Personajes de videojuegos',
      subtitle: 'Héroes y villanos de tus juegos favoritos.',
      limit: 6,
      buttons: [{ label: 'Ver todos', kind: 'link', href: '/catalogo', style: 'outline' }],
    },
    {
      id: 'anime', type: 'products', visible: true, variant: 'shelf', category: 'Anime', align: 'left',
      eyebrow: '', title: 'Personajes de anime',
      subtitle: 'Tus protagonistas favoritos, pintados a mano.',
      limit: 6,
      buttons: [{ label: 'Ver todos', kind: 'link', href: '/catalogo', style: 'outline' }],
    },
    {
      id: 'trabajos', type: 'gallery', visible: true,
      eyebrow: 'Hecho a pedido', title: 'Trabajos realizados',
      subtitle: 'Algunas de las figuras que fabriqué para mis clientes.',
      items: [
        { id: 'g1', image: '/trabajos/eris.jpg', caption: 'Figura pintada a mano', ratio: 0.578 },
        { id: 'g2', image: '/trabajos/reze.jpg', caption: 'Figura pintada a mano', ratio: 0.749 },
        { id: 'g3', image: '/trabajos/cabeza.jpg', caption: 'Pintando una cabeza', ratio: 0.589 },
        { id: 'g4', image: '/trabajos/rubia.jpg', caption: 'Figura pintada a mano', ratio: 0.749 },
        { id: 'g5', image: '/trabajos/gojo.jpg', caption: 'Figura pintada a mano', ratio: 0.563 },
        { id: 'g6', image: '/trabajos/pulpo.jpg', caption: 'Figura pintada a mano', ratio: 0.497 },
        { id: 'g7', image: '/trabajos/2b.jpg', caption: 'Figura pintada a mano', ratio: 0.373 },
      ],
      buttons: [{ label: 'Quiero la mía', kind: 'whatsapp', message: 'Hola! Vi tus trabajos y quiero encargar una figura.', style: 'primary' }],
    },
    {
      id: 'instagram', type: 'instagram', visible: true,
      eyebrow: 'Seguinos', title: 'Apoyanos en Instagram',
      text: 'Subimos reels, historias y promos con el proceso de cada figura y las novedades del taller. Seguinos y sumate a la comunidad ChillaLabs.',
      image: '/sobre-mi/instagram.jpg',
      handle: '@chilla_labs', url: 'https://www.instagram.com/chilla_labs/', buttonLabel: 'Seguinos en Instagram',
      points: ['Reels del proceso', 'Historias del taller', 'Promos y novedades'],
    },
    {
      id: 'proceso', type: 'steps', visible: true, tinted: true,
      eyebrow: 'Proceso', title: 'Cómo se hace una figura',
      subtitle: 'Un trabajo artesanal de principio a fin, con cada etapa hecha a mano.',
      items: [
        { icon: 'box', title: 'Modelado y moldeo', text: 'Se prepara el modelo y se fabrica la pieza en resina, con un nivel de detalle muy superior al de la impresión común.' },
        { icon: 'layers', title: 'Lijado y base', text: 'Se retiran soportes, se lija y se prepara la superficie para que la pintura quede pareja y sin marcas.' },
        { icon: 'spray', title: 'Aerógrafo', text: 'Degradés, sombras y volúmenes con aerógrafo, para un acabado suave y realista.' },
        { icon: 'brush', title: 'Detalles a mano', text: 'Ojos, texturas y detalles finos pintados a pincel, y barniz final para proteger la pieza.' },
      ],
    },
    {
      id: 'como-pedir', type: 'steps', visible: true, tinted: false,
      eyebrow: 'Cómo pedir', title: 'Pedir tu figura es simple', subtitle: '',
      items: [
        { icon: 'message', title: 'Escribime por WhatsApp', text: 'Elegí una figura del catálogo o contame qué personaje querés. Te confirmo el precio y el plazo.' },
        { icon: 'wallet', title: 'Pagás en 1 o 2 pagos', text: 'Podés abonar todo junto o en dos pagos: una **seña del 50%** para reservar y empezar a trabajar en tu figura.' },
        { icon: 'package', title: 'Recibís tu figura', text: 'Cuando está terminada te mando fotos. Si elegiste dos pagos, abonás el **50% restante** y la retirás o te la envío.' },
      ],
    },
    { id: 'resenas', type: 'reviews', visible: true, ...DEFAULT_REVIEWS, buttons: DEFAULT_REVIEWS.buttons.map(b => ({ ...b })) },
    {
      id: 'cta', type: 'cta', visible: true,
      title: '¿Tenés un personaje en mente?',
      text: 'Contame la idea y vemos si se puede hacer. Te respondo por WhatsApp con precio y tiempos.',
      buttons: [{ label: 'Escribime por WhatsApp', kind: 'whatsapp', message: '', style: 'whatsapp' }],
    },
  ],
}

export const DEFAULT_DISCOUNTS: Discount[] = ['CHILLA15', 'ANIME15', 'GAMING15', 'DAI15'].map(code => (
  { id: code.toLowerCase(), code, percent: 15, active: true }
))

export function isDiscountUsable(d: Discount, today = new Date().toISOString().slice(0, 10)): boolean {
  return d.active && (!d.expiresAt || d.expiresAt >= today)
}
