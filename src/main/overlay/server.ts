import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import express from 'express'
import { WebSocketServer, type WebSocket } from 'ws'
import type { Look, OverlayMessage, OverlayState, Passage } from '@shared/types'

const HOST = '127.0.0.1'
const PORT_ATTEMPTS = 10
const MAX_PORT = 65535
const SYSTEM_PORT = 0
const RETRYABLE = new Set(['EADDRINUSE', 'EACCES'])
const HELLO_MS = 3000
const PAGE = new Set(['/', '/overlay', '/overlay.html'])

interface Client {
  build: string | null
  since: number
}

export interface OverlayPaths {
  overlayDir: string
  fontsDir: string
}

let server: Server | null = null
let sockets: WebSocketServer | null = null
let port = 0
let error: string | null = null
let staged: Passage | null = null
let shown: Passage | null = null
let visible = false
let look: Look | null = null
let build = ''
const clients = new Map<WebSocket, Client>()

const listeners = new Set<(state: OverlayState) => void>()

export function overlayState(): OverlayState {
  return {
    running: Boolean(server?.listening),
    port,
    url: port ? `http://localhost:${port}/overlay.html?live=1` : '',
    clients: clients.size,
    outdated: countOutdated(),
    error
  }
}

function countOutdated(): number {
  const now = Date.now()
  let count = 0
  for (const client of clients.values()) {
    if (client.build === null ? now - client.since >= HELLO_MS : client.build !== build) count++
  }
  return count
}

function buildId(dir: string): string {
  const hash = createHash('sha1')
  for (const file of readdirSync(dir).sort())
    hash.update(file).update(readFileSync(join(dir, file)))
  return hash.digest('hex').slice(0, 12)
}

function page(dir: string): string {
  const html = readFileSync(join(dir, 'overlay.html'), 'utf8')
  return html.replace('<html lang="es">', `<html lang="es" data-build="${build}">`)
}

function withLook(html: string): string {
  if (!look) return html
  const style = Object.entries(look.vars)
    .filter(([name]) => /^--ov-[a-z-]+$/.test(name))
    .map(([name, value]) => `${name}: ${String(value).replace(/[^#0-9a-zA-Z., ()-]/g, '')}`)
    .join('; ')
  return html.replace('data-comp="pantalla"', `data-comp="${look.comp}" style="${style}"`)
}

export function onOverlayState(listener: (state: OverlayState) => void): void {
  listeners.add(listener)
}

function emit(): void {
  const state = overlayState()
  for (const listener of listeners) listener(state)
}

function send(message: OverlayMessage): void {
  const raw = JSON.stringify(message)
  for (const client of sockets?.clients ?? []) {
    if (client.readyState === client.OPEN) client.send(raw)
  }
}

interface Built {
  http: Server
  sockets: WebSocketServer
}

function serve(current: OverlayPaths): Built {
  build = buildId(current.overlayDir)
  const html = page(current.overlayDir)
  const app = express()
  app.disable('x-powered-by')
  app.get([...PAGE], (_request, response) => {
    response.set('Cache-Control', 'no-store')
    response.type('html').send(withLook(html))
  })
  app.use('/fonts', express.static(current.fontsDir))
  app.use(express.static(current.overlayDir))

  const http = createServer(app)
  http.on('error', (cause) => {
    void cause
  })
  const wss = new WebSocketServer({ server: http, path: '/ws' })
  wss.on('error', (cause) => {
    void cause
  })
  wss.on('connection', (socket) => {
    clients.set(socket, { build: null, since: Date.now() })
    socket.on('message', (raw) => {
      const client = clients.get(socket)
      if (!client) return
      try {
        const message = JSON.parse(String(raw)) as { type?: string; build?: string }
        if (message.type !== 'hola') return
        client.build = typeof message.build === 'string' ? message.build : ''
        emit()
      } catch {
        return
      }
    })
    setTimeout(emit, HELLO_MS + 50)
    socket.send(
      JSON.stringify({
        type: 'estado',
        passage: visible ? shown : staged,
        staged,
        visible,
        look: look ?? undefined
      } satisfies OverlayMessage)
    )
    socket.on('close', () => {
      clients.delete(socket)
      emit()
    })
    emit()
  })
  return { http, sockets: wss }
}

function bind(http: Server, candidate: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const onError = (cause: NodeJS.ErrnoException): void => {
      http.removeListener('listening', onListening)
      reject(cause)
    }
    const onListening = (): void => {
      http.removeListener('error', onError)
      resolve((http.address() as AddressInfo).port)
    }
    http.once('error', onError)
    http.once('listening', onListening)
    http.listen(candidate, HOST)
  })
}

function candidates(desired: number): number[] {
  const ports: number[] = []
  for (let attempt = 0; attempt <= PORT_ATTEMPTS; attempt++) {
    if (desired + attempt <= MAX_PORT) ports.push(desired + attempt)
  }
  ports.push(SYSTEM_PORT)
  return ports
}

async function discard(built: Built): Promise<void> {
  for (const client of built.sockets.clients) client.terminate()
  await new Promise<void>((resolve) => built.sockets.close(() => resolve()))
  if (built.http.listening) {
    await new Promise<void>((resolve) => built.http.close(() => resolve()))
  }
}

export async function startOverlayServer(
  next: OverlayPaths,
  desired: number
): Promise<OverlayState> {
  await stopOverlayServer()
  port = 0
  error = null
  for (const candidate of candidates(desired)) {
    const built = serve(next)
    try {
      port = await bind(built.http, candidate)
      server = built.http
      sockets = built.sockets
      error = null
      break
    } catch (cause) {
      await discard(built)
      error = cause instanceof Error ? cause.message : String(cause)
      if (!RETRYABLE.has((cause as NodeJS.ErrnoException).code ?? '')) break
    }
  }
  emit()
  return overlayState()
}

export async function stopOverlayServer(): Promise<void> {
  const current = server
  const currentSockets = sockets
  server = null
  sockets = null
  clients.clear()
  if (currentSockets) {
    for (const client of currentSockets.clients) client.terminate()
    await new Promise<void>((resolve) => currentSockets.close(() => resolve()))
  }
  if (current) {
    await new Promise<void>((resolve) => {
      current.close(() => resolve())
      current.closeAllConnections()
    })
  }
}

function same(one: Passage | null, other: Passage): boolean {
  return (
    one !== null &&
    one.reference === other.reference &&
    one.version === other.version &&
    one.html === other.html &&
    one.fit === other.fit
  )
}

export function setOverlayLook(next: Look): void {
  look = next
  send({ type: 'apariencia', look: next })
}

export function setOverlayContent(passage: Passage): boolean {
  if (same(staged, passage)) return false
  staged = passage
  if (!visible) shown = passage
  send({ type: 'contenido', passage })
  return true
}

export function showOverlay(): void {
  visible = true
  shown = staged ?? shown
  send({ type: 'mostrar' })
}

export function hideOverlay(): void {
  visible = false
  send({ type: 'ocultar' })
}
