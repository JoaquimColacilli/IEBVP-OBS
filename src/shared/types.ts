export type ObsStatus = 'desconectado' | 'conectando' | 'conectado'

export type ReturnMode = 'anterior' | 'fija'

export type Tema = 'claro' | 'oscuro' | 'sistema'

export const ZOOM_STEPS = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]

export type Fit = 's' | 'm' | 'l' | 'xl'

export type Composicion = 'pantalla' | 'velo' | 'franja'

export type EstiloCamara = 'velo' | 'franja'

export type ColorTexto = 'auto' | 'oscuro' | 'claro'

export interface Apariencia {
  camara: boolean
  estilo: EstiloCamara
  fuente: string
  fondo: string
  opacidad: number
  texto: ColorTexto
}

export interface Look {
  comp: Composicion
  vars: Record<string, string>
}

export interface AppearanceState {
  look: Look
  pending: boolean
}

export interface CameraSource {
  name: string
  kind: 'escena' | 'entrada'
}

export interface VersionInfo {
  id: string
  name: string
  publisher: string
  credit: string
  books: number
  verses: number
}

export interface BookInfo {
  id: string
  name: string
  abbrevs: string[]
  verses: number[]
}

export interface PassageVerse {
  number: number
  text: string
}

export interface Passage {
  bookId: string
  book: string
  chapter: number
  from: number
  to: number
  reference: string
  version: string
  credit: string
  text: string
  html: string
  fit: Fit
  verses: PassageVerse[]
}

export interface Candidate {
  reference: string
  query: string
}

export interface SearchHit {
  ok: true
  passage: Passage
}

export interface SearchMiss {
  ok: false
  query: string
  title: string
  detail: string
  candidates: Candidate[]
}

export type SearchResult = SearchHit | SearchMiss

export interface ObsSettings {
  host: string
  port: number
  password: string
}

export interface QueueItem {
  reference: string
  version: string
}

export interface SavedQueue {
  at: number
  items: QueueItem[]
}

export interface Settings {
  obs: ObsSettings
  sceneName: string
  inputName: string
  returnMode: ReturnMode
  returnScene: string
  version: string
  overlayPort: number
  wizardDone: boolean
  zoom: number
  apariencia: Apariencia
  tema: Tema
  novedades: string
}

export interface ObsState {
  status: ObsStatus
  error: string | null
  obsVersion: string | null
  websocketVersion: string | null
  currentScene: string | null
  scenes: string[]
  warning: string | null
  canvas: Canvas | null
}

export interface Canvas {
  width: number
  height: number
}

export interface OverlayState {
  running: boolean
  port: number
  url: string
  clients: number
  outdated: number
  error: string | null
}

export interface AirState {
  onAir: boolean
  since: number | null
  passage: Passage | null
  previousScene: string | null
  notice: string | null
}

export type UpdateStatus = 'inactivo' | 'buscando' | 'descargando' | 'listo' | 'error'

export interface UpdateState {
  status: UpdateStatus
  version: string | null
  percent: number
  error: string | null
  supported: boolean
}

export interface AppInfo {
  version: string
  repository: string
}

export interface AutoConfigureResult {
  sceneName: string
  inputName: string
  url: string
  canvas: Canvas
  createdScene: boolean
  createdInput: boolean
}

export interface OverlayMessage {
  type: 'estado' | 'contenido' | 'mostrar' | 'ocultar' | 'hola' | 'apariencia'
  build?: string
  passage?: Passage | null
  staged?: Passage | null
  visible?: boolean
  look?: Look
}
