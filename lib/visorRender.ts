/** Genera en el navegador las vistas girables de un modelo STL (three.js). El STL no sale de la compu. */
import { VISOR, frameName } from '@/lib/visores'

export type RenderedFrame = { name: string; blob: Blob }

function parseStlPositions(buf: ArrayBuffer): Float32Array {
  const dv = new DataView(buf)
  if (buf.byteLength >= 84) {
    const n = dv.getUint32(80, true)
    if (84 + n * 50 === buf.byteLength) {                       // STL binario
      const out = new Float32Array(n * 9)
      for (let i = 0; i < n; i++) {
        const o = 84 + i * 50 + 12
        for (let k = 0; k < 9; k++) out[i * 9 + k] = dv.getFloat32(o + k * 4, true)
      }
      return out
    }
  }
  const txt = new TextDecoder().decode(buf), nums: number[] = []      // STL de texto
  const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m: RegExpExecArray | null
  while ((m = re.exec(txt))) nums.push(+m[1], +m[2], +m[3])
  if (!nums.length || nums.length % 9) throw new Error('No pude leer ese archivo STL.')
  return Float32Array.from(nums)
}

function matcapTexture(THREE: typeof import('three')) {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(s * 0.38, s * 0.3, s * 0.02, s / 2, s / 2, s * 0.62)
  grad.addColorStop(0, '#d8d4e6'); grad.addColorStop(0.35, '#a7a2bc'); grad.addColorStop(0.7, '#767190'); grad.addColorStop(1, '#3d3a52')
  g.fillStyle = grad; g.fillRect(0, 0, s, s)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

export async function renderVisorFrames(files: ArrayBuffer[], onProgress: (done: number, total: number, last?: Blob) => void, shouldStop: () => boolean = () => false): Promise<RenderedFrame[]> {
  const THREE = await import('three')
  const { rows, cols, w, h, bg, elevations } = VISOR
  const parts = files.map(parseStlPositions)
  const total = parts.reduce((a, p) => a + p.length, 0)
  const pos = new Float32Array(total); let off = 0
  for (const p of parts) { pos.set(p, off); off += p.length }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.rotateX(-Math.PI / 2)                                    // los STL vienen con Z arriba; acá Y arriba
  geo.computeBoundingBox()
  const bb = geo.boundingBox!, ctr = bb.getCenter(new THREE.Vector3())
  const H = bb.max.y - bb.min.y
  let rmax = 0
  for (let i = 0; i < pos.length; i += 3) rmax = Math.max(rmax, Math.hypot(pos[i] - ctr.x, pos[i + 2] - ctr.z))
  if (!(H > 0) || !(rmax > 0)) throw new Error('El modelo está vacío.')
  if (pos.length / 9 < 400_000) {                               // modelo liviano: suavizar; si es muy denso, las caras ya son diminutas
    const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js')
    const merged = mergeVertices(geo, 1e-4 * H); merged.computeVertexNormals(); geo.copy(merged)
  } else geo.computeVertexNormals()

  // encuadre fijo para todas las vistas: entra en la más exigente (la de más arriba)
  let hh = 0
  for (const e of elevations) { const a = e * Math.PI / 180; hh = Math.max(hh, (H * Math.cos(a) + 2 * rmax * Math.sin(a)) / 2) }
  hh = Math.max(hh * 1.08, (rmax * 1.08 * h) / w)

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  const S = VISOR.hiScale
  renderer.setPixelRatio(1); renderer.setSize(w * S, h * S, false); renderer.setClearColor(bg)
  const small = document.createElement('canvas'); small.width = w; small.height = h
  const sctx = small.getContext('2d')!; sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high'
  const toBlob = (cv: HTMLCanvasElement, q: number) => new Promise<Blob>((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('No pude generar la imagen.'))), 'image/jpeg', q))
  const scene = new THREE.Scene()
  const mat = new THREE.MeshMatcapMaterial({ matcap: matcapTexture(THREE) })
  scene.add(new THREE.Mesh(geo, mat))
  const cam = new THREE.OrthographicCamera(-hh * w / h, hh * w / h, hh, -hh, 0.01, ctr.length() + H * 20 + rmax * 20)
  const D = H * 10 + rmax * 10

  const frames: RenderedFrame[] = []
  try {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (shouldStop()) throw new Error('Cancelado.')
      const az = (c / cols) * Math.PI * 2, el = elevations[r] * Math.PI / 180
      cam.position.set(ctr.x + Math.sin(az) * Math.cos(el) * D, ctr.y + Math.sin(el) * D, ctr.z + Math.cos(az) * Math.cos(el) * D)
      cam.lookAt(ctr); cam.updateMatrixWorld()
      renderer.render(scene, cam)
      const hiBlob = await toBlob(renderer.domElement, 0.8)                       // foto grande: solo se baja al acercar
      sctx.drawImage(renderer.domElement, 0, 0, w, h)
      const blob = await toBlob(small, 0.82)                                      // foto liviana: la que se usa al girar
      frames.push({ name: frameName(r, c), blob }, { name: frameName(r, c, true), blob: hiBlob })
      onProgress(frames.length / 2, rows * cols, blob)
      if (frames.length % 8 === 0) await new Promise(r2 => setTimeout(r2, 0))   // deja respirar a la pantalla
    }
  } finally { geo.dispose(); mat.dispose(); renderer.dispose(); renderer.forceContextLoss() }
  return frames
}
