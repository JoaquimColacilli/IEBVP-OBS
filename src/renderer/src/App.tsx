import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  AirState,
  AppearanceState,
  BookInfo,
  ObsSettings,
  ObsState,
  OverlayState,
  Passage,
  SavedQueue,
  SearchResult,
  Settings,
  UpdateState,
  VersionInfo
} from '@shared/types'
import { APARIENCIA_INICIAL, lookOf } from '@shared/appearance'
import { sameReference } from '@shared/passage'
import type { HistoryEntry, ImportReport } from './components/Cola'
import Apariencia from './components/Apariencia'
import Configuracion from './components/Configuracion'
import Consola from './components/Consola'
import Novedades, { NOVEDADES } from './components/Novedades'
import Titlebar from './components/Titlebar'
import Wizard from './components/Wizard'
import { partReferences, planFor, prepared } from './lib/fit'
import { hourOf, messageOf, type Captura } from './lib/format'
import { chapterVerses, neighbourVerse } from './lib/passage'

const EMPTY_OBS: ObsState = {
  status: 'desconectado',
  error: null,
  obsVersion: null,
  websocketVersion: null,
  currentScene: null,
  scenes: [],
  warning: null,
  canvas: null
}

const EMPTY_AIR: AirState = {
  onAir: false,
  since: null,
  passage: null,
  previousScene: null,
  notice: null
}

const EMPTY_OVERLAY: OverlayState = {
  running: false,
  port: 0,
  url: '',
  clients: 0,
  outdated: 0,
  error: null
}

const EMPTY_UPDATE: UpdateState = {
  status: 'inactivo',
  version: null,
  percent: 0,
  error: null,
  supported: false
}

const EMPTY_APPEARANCE: AppearanceState = {
  look: lookOf(APARIENCIA_INICIAL),
  pending: false
}

const FIELDS = 'input, select, textarea, button, a[href], summary, [tabindex], [contenteditable]'

export default function App(): React.JSX.Element | null {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [versions, setVersions] = useState<VersionInfo[]>([])
  const [books, setBooks] = useState<BookInfo[]>([])
  const [obs, setObs] = useState<ObsState>(EMPTY_OBS)
  const [air, setAir] = useState<AirState>(EMPTY_AIR)
  const [overlay, setOverlay] = useState<OverlayState>(EMPTY_OVERLAY)
  const [update, setUpdate] = useState<UpdateState>(EMPTY_UPDATE)
  const [appearance, setAppearance] = useState<AppearanceState>(EMPTY_APPEARANCE)
  const [captura, setCaptura] = useState<Captura | null>(null)
  const [fondo, setFondo] = useState(false)
  const [appVersion, setAppVersion] = useState('')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [queue, setQueue] = useState<Passage[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [guardada, setGuardada] = useState<SavedQueue | null>(null)
  const [perdidas, setPerdidas] = useState<string[]>([])
  const [avisoCola, setAvisoCola] = useState('')
  const [selected, setSelected] = useState(-1)
  const [showConfig, setShowConfig] = useState(false)
  const [compact, setCompact] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const queueRef = useRef<Passage[]>([])
  const savedQueueRef = useRef(queue)
  const booksRef = useRef<BookInfo[]>([])
  const shownRef = useRef<Passage | null>(null)
  const canEmitRef = useRef(false)
  const livePassageRef = useRef<Passage | null>(null)
  const overlayRef = useRef<OverlayState>(EMPTY_OVERLAY)
  const compRef = useRef(EMPTY_APPEARANCE.look.comp)

  useEffect(() => {
    queueRef.current = queue
  }, [queue])

  useEffect(() => {
    if (savedQueueRef.current === queue) return
    savedQueueRef.current = queue
    window.versiculos.queue.save(queue.map(({ reference, version }) => ({ reference, version })))
  }, [queue])

  useEffect(() => {
    overlayRef.current = overlay
  }, [overlay])

  const comp = appearance.look.comp

  useEffect(() => {
    compRef.current = comp
  }, [comp])

  useEffect(() => {
    booksRef.current = books
  }, [books])

  useEffect(() => {
    canEmitRef.current = air.onAir && obs.status === 'conectado'
    livePassageRef.current = air.onAir ? air.passage : null
  }, [air.onAir, air.passage, obs.status])

  useEffect(() => {
    const api = window.versiculos
    void Promise.all([
      api.settings.get(),
      api.versions.list(),
      api.obs.state(),
      api.air.state(),
      api.overlay.state(),
      api.update.state(),
      api.app.info(),
      api.appearance.state()
    ]).then(
      ([nextSettings, nextVersions, nextObs, nextAir, nextOverlay, nextUpdate, info, look]) => {
        setSettings(nextSettings)
        setVersions(nextVersions)
        setObs(nextObs)
        setAir(nextAir)
        setOverlay(nextOverlay)
        setUpdate(nextUpdate)
        setAppVersion(info.version)
        setAppearance(look)
      }
    )
    void api.queue.saved().then(setGuardada)
    const off = [
      api.onObsState(setObs),
      api.onAirState((next) => {
        setAir(next)
        if (next.onAir && next.notice) setFailure(null)
      }),
      api.onOverlayState(setOverlay),
      api.onUpdateState(setUpdate),
      api.onSettings(setSettings),
      api.onAppearance(setAppearance)
    ]
    return () => off.forEach((unsubscribe) => unsubscribe())
  }, [])

  const found = result?.ok ? result.passage : null
  const staged = useMemo(() => (found ? prepared(found, comp) : null), [found, comp])
  const live = air.onAir ? air.passage : null
  const shown = staged ?? live
  const plan = staged ? planFor(staged, comp) : null
  const blocked = staged && plan && !plan.fits ? partReferences(staged, plan.parts) : null

  useEffect(() => {
    if (staged && planFor(staged, comp).fits) void window.versiculos.air.preview(staged)
  }, [staged, comp])

  useEffect(() => {
    shownRef.current = shown
  }, [shown])

  const bibleVersion = settings?.version

  useEffect(() => {
    if (!bibleVersion) return
    void window.versiculos.bible.books(bibleVersion).then(setBooks)
  }, [bibleVersion])

  useEffect(() => {
    const since = air.since
    if (!air.onAir || since === null) return
    const tick = (): void => setElapsed(Date.now() - since)
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [air.onAir, air.since])

  useEffect(() => {
    if (settings && !showConfig && settings.wizardDone) inputRef.current?.focus()
  }, [compact, settings, showConfig])

  const toggleCompact = useCallback(() => {
    const next = !compact
    setCompact(next)
    if (next) setShowConfig(false)
    void window.versiculos.window.compact(next)
  }, [compact])

  const save = useCallback((patch: Partial<Settings>) => {
    void window.versiculos.settings.set(patch).then(setSettings)
  }, [])

  const focusSearch = useCallback((select = true) => {
    setShowConfig(false)
    requestAnimationFrame(() => {
      const node = inputRef.current
      if (!node) return
      node.focus()
      if (select) node.select()
    })
  }, [])

  const enqueue = useCallback((passage: Passage, replacing = -1): number => {
    const current = queueRef.current
    const index = current.findIndex((item) => sameReference(item, passage))
    if (index >= 0) return index
    if (replacing >= 0 && current[replacing]?.reference === passage.reference) {
      const next = [...current]
      next[replacing] = passage
      setQueue(next)
      return replacing
    }
    setQueue([...current, passage])
    return current.length
  }, [])

  const emit = useCallback(async (passage: Passage) => {
    const next = await window.versiculos.air.show(prepared(passage, compRef.current))
    setElapsed(0)
    setAir(next)
    setFailure(null)
    setHistory((current) => {
      const [latest] = current
      if (latest && latest.reference === passage.reference && latest.version === passage.version)
        return current
      return [
        {
          reference: passage.reference,
          version: passage.version,
          time: hourOf(next.since ?? Date.now())
        },
        ...current
      ]
    })
  }, [])

  const emitLive = useCallback(
    async (passage: Passage) => {
      if (!canEmitRef.current || !planFor(passage, compRef.current).fits) return
      if (sameReference(livePassageRef.current, passage)) return
      if (overlayRef.current.clients === 0) return
      try {
        await emit(passage)
      } catch (cause) {
        setFailure(messageOf(cause))
        setAir(await window.versiculos.air.state())
      }
    },
    [emit]
  )

  const runSearch = useCallback(
    async (text: string, id: string, options: { emit?: boolean; replacing?: number } = {}) => {
      const trimmed = text.trim()
      if (!trimmed) {
        setResult(null)
        return
      }
      const found = await window.versiculos.bible.search(trimmed, id)
      setFailure(null)
      if (!found.ok) {
        setResult(found)
        return
      }
      const passage = found.passage
      setResult({ ok: true, passage })
      setSelected(enqueue(passage, options.replacing ?? -1))
      if (options.emit !== false) await emitLive(passage)
    },
    [emitLive, enqueue]
  )

  const submit = useCallback(() => {
    if (!settings) return
    void runSearch(query, settings.version).then(() => {
      const node = inputRef.current
      if (node && document.activeElement === node) node.select()
    })
  }, [query, runSearch, settings])

  const changeVersion = useCallback(
    (next: string) => {
      save({ version: next })
      void runSearch(query, next, { emit: false, replacing: selected })
    },
    [query, runSearch, save, selected]
  )

  const pick = useCallback((index: number): Passage | null => {
    const passage = queueRef.current[index]
    if (!passage) return null
    setSelected(index)
    setQuery(passage.reference)
    setResult({ ok: true, passage })
    setFailure(null)
    return passage
  }, [])

  const pickLive = useCallback(
    async (index: number) => {
      const passage = pick(index)
      if (passage) await emitLive(passage)
    },
    [emitLive, pick]
  )

  const goLive = useCallback(async () => {
    if (!staged || obs.status !== 'conectado' || overlay.clients === 0) return
    if (!planFor(staged, comp).fits) return
    if (!sameReference(livePassageRef.current, staged)) {
      try {
        await emit(staged)
      } catch (cause) {
        setFailure(messageOf(cause))
        setAir(await window.versiculos.air.state())
      }
    }
    focusSearch()
  }, [comp, emit, focusSearch, obs.status, overlay.clients, staged])

  const goBack = useCallback(async () => {
    const next = await window.versiculos.air.back()
    setElapsed(0)
    setAir(next)
    focusSearch(false)
  }, [focusSearch])

  const hideText = useCallback(async () => {
    setAir(await window.versiculos.air.blank())
    focusSearch(false)
  }, [focusSearch])

  const step = useCallback(
    async (delta: number) => {
      const current = queueRef.current
      if (!current.length) return
      const base = selected < 0 ? (delta > 0 ? -1 : 0) : selected
      const next = Math.min(current.length - 1, Math.max(0, base + delta))
      if (next === selected) return
      const passage = pick(next)
      if (passage) await emitLive(passage)
    },
    [emitLive, pick, selected]
  )

  const stepVerse = useCallback(
    (delta: -1 | 1) => {
      const passage = shownRef.current
      if (!passage) return
      const target = neighbourVerse(passage, chapterVerses(booksRef.current, passage), delta)
      if (!target) return
      setQuery(target)
      void runSearch(target, passage.version)
    },
    [runSearch]
  )

  const remove = useCallback((index: number) => {
    setQueue(queueRef.current.filter((_, position) => position !== index))
    setSelected((current) => {
      if (current < 0) return current
      if (index < current) return current - 1
      if (index === current) return -1
      return current
    })
  }, [])

  const reorder = useCallback((from: number, to: number) => {
    const current = [...queueRef.current]
    if (to < 0 || to >= current.length || from === to) return
    const [moved] = current.splice(from, 1)
    current.splice(to, 0, moved)
    setQueue(current)
    setSelected((position) => {
      if (position < 0) return position
      if (position === from) return to
      if (from < position && to >= position) return position - 1
      if (from > position && to <= position) return position + 1
      return position
    })
  }, [])

  const clear = useCallback(() => {
    setQuery('')
    setResult(null)
    setSelected(-1)
    setFailure(null)
    focusSearch()
  }, [focusSearch])

  const split = useCallback(async () => {
    if (!result?.ok) return
    const whole = result.passage
    const wholePlan = planFor(whole, compRef.current)
    if (wholePlan.fits || wholePlan.parts.length < 2) return
    const found = await window.versiculos.bible.searchMany(
      partReferences(whole, wholePlan.parts),
      whole.version
    )
    const pieces = found.flatMap((item) => (item.ok ? [item.passage] : []))
    if (pieces.length !== wholePlan.parts.length) return
    const current = queueRef.current
    const at = current.findIndex((item) => sameReference(item, whole))
    const kept = current.filter(
      (item) => !sameReference(item, whole) && !pieces.some((piece) => sameReference(piece, item))
    )
    const before =
      at >= 0 ? current.slice(0, at).filter((item) => kept.includes(item)).length : kept.length
    setQueue([...kept.slice(0, before), ...pieces, ...kept.slice(before)])
    setSelected(before)
    setQuery(pieces[0].reference)
    setResult({ ok: true, passage: pieces[0] })
    focusSearch()
  }, [focusSearch, result])

  const clearQueue = useCallback(() => {
    setQueue([])
    setSelected(-1)
  }, [])

  const importQueue = useCallback(
    async (queries: string[]): Promise<ImportReport> => {
      const results = await window.versiculos.bible.searchMany(queries, bibleVersion)
      const next = [...queueRef.current]
      const failed: string[] = []
      let added = 0
      let repeated = 0
      results.forEach((found, position) => {
        if (!found.ok) {
          failed.push(queries[position])
          return
        }
        const passage = found.passage
        if (next.some((item) => sameReference(item, passage))) {
          repeated++
          return
        }
        next.push(passage)
        added++
      })
      setQueue(next)
      return { added, repeated, failed }
    },
    [bibleVersion]
  )

  const restoreQueue = useCallback(async () => {
    const saved = guardada
    if (!saved) return
    setGuardada(null)
    const found = await Promise.all(
      saved.items.map((item) => window.versiculos.bible.search(item.reference, item.version))
    )
    const next = [...queueRef.current]
    const missing: string[] = []
    found.forEach((item, position) => {
      if (!item.ok) {
        missing.push(saved.items[position].reference)
        return
      }
      if (!next.some((passage) => sameReference(passage, item.passage))) next.push(item.passage)
    })
    setQueue(next)
    setPerdidas(missing)
    const total = saved.items.length
    const done = total - missing.length
    setAvisoCola(
      missing.length
        ? `Volvieron ${done} de ${total} citas.`
        : `Volvió la cola, con ${total === 1 ? '1 cita' : `${total} citas`}.`
    )
    focusSearch(false)
  }, [focusSearch, guardada])

  const discardSaved = useCallback(() => {
    if (guardada) {
      setGuardada(null)
      window.versiculos.queue.save(
        queueRef.current.map(({ reference, version }) => ({ reference, version }))
      )
    }
    setPerdidas([])
    focusSearch(false)
  }, [focusSearch, guardada])

  const reloadOverlay = useCallback(async () => {
    await window.versiculos.obs.reloadOverlay()
  }, [])

  const capturar = useCallback(async (): Promise<string | null> => {
    try {
      const url = await window.versiculos.obs.screenshot()
      setCaptura({ url, at: Date.now() })
      return null
    } catch (cause) {
      return messageOf(cause)
    }
  }, [])

  const sobreCamara = useCallback(
    (on: boolean) => {
      if (!settings || settings.apariencia.camara === on) return
      save({ apariencia: { ...settings.apariencia, camara: on } })
      if (on && !air.onAir && obs.status === 'conectado') void capturar()
    },
    [air.onAir, capturar, obs.status, save, settings]
  )

  const ready = Boolean(settings?.wizardDone)
  const onConsole = ready && !showConfig

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        focusSearch()
        return
      }
      if (!ready) return
      if (document.querySelector(':modal, :popover-open')) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('dialog[open], [popover]')) return
      const tag = target?.tagName
      const inSearch = target === inputRef.current
      const free = inSearch || !target || !target.closest(FIELDS)
      if (event.key === 'Enter' && event.ctrlKey) {
        if (tag === 'TEXTAREA' || tag === 'SELECT') return
        event.preventDefault()
        void goLive()
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        if (free) void goBack()
        else if (onConsole) focusSearch(false)
        else target?.blur()
        return
      }
      if (!onConsole || !free || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault()
        stepVerse(event.key === 'ArrowRight' ? 1 : -1)
        return
      }
      if (event.altKey) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        void step(event.key === 'ArrowDown' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focusSearch, goBack, goLive, onConsole, ready, step, stepVerse])

  const test = useCallback(async (next: ObsSettings) => {
    const state = await window.versiculos.obs.connect(next)
    setObs(state)
    setSettings(await window.versiculos.settings.get())
  }, [])

  const autoconfigure = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    try {
      const done = await window.versiculos.obs.autoconfigure()
      const size = `${done.canvas.width}×${done.canvas.height}`
      const hecho = done.createdScene ? 'Se creó' : 'Se actualizó'
      return { ok: true, message: `Listo. ${hecho} la escena «${done.sceneName}», a ${size}.` }
    } catch (cause) {
      return { ok: false, message: messageOf(cause) }
    }
  }, [])

  if (!settings) return null

  const install = (): void => void window.versiculos.update.install()

  if (!settings.wizardDone && !showConfig) {
    return (
      <div className="app">
        <Titlebar
          obs={obs}
          air={air}
          update={update}
          elapsed={elapsed}
          onInstall={install}
          onSettings={() => {
            save({ wizardDone: true, novedades: NOVEDADES })
            setShowConfig(true)
          }}
        />
        <Wizard
          settings={settings}
          obs={obs}
          overlay={overlay}
          onSave={save}
          onTest={test}
          onAutoconfigure={autoconfigure}
          onFinish={() => save({ wizardDone: true, novedades: NOVEDADES })}
        />
      </div>
    )
  }

  const verses = shown ? chapterVerses(books, shown) : 0
  const prevVerse = shown ? neighbourVerse(shown, verses, -1) : null
  const nextVerse = shown ? neighbourVerse(shown, verses, 1) : null

  return (
    <div className={compact ? 'app is-compact' : 'app'} data-live={air.onAir || undefined}>
      <Titlebar
        obs={obs}
        air={air}
        update={update}
        elapsed={elapsed}
        compact={compact}
        onInstall={install}
        onSettings={showConfig ? undefined : () => setShowConfig(true)}
        onCompact={toggleCompact}
      />
      {showConfig && !compact ? (
        <Configuracion
          settings={settings}
          versions={versions}
          obs={obs}
          overlay={overlay}
          onAir={air.onAir}
          update={update}
          appVersion={appVersion}
          onSave={save}
          onTest={test}
          onAutoconfigure={autoconfigure}
          onFondo={() => setFondo(true)}
          onBack={() => setShowConfig(false)}
        />
      ) : (
        <Consola
          compact={compact}
          settings={settings}
          versions={versions}
          books={books}
          obs={obs}
          air={air}
          overlay={overlay}
          update={update}
          appVersion={appVersion}
          query={query}
          result={result}
          staged={staged}
          shown={shown}
          blocked={blocked}
          failure={failure}
          queue={queue}
          history={history}
          guardada={guardada}
          perdidas={perdidas}
          avisoCola={avisoCola}
          selected={selected}
          prevVerse={prevVerse}
          nextVerse={nextVerse}
          inputRef={inputRef}
          look={appearance.look}
          captura={captura}
          pendiente={appearance.pending}
          onSobreCamara={sobreCamara}
          onQuery={setQuery}
          onSubmit={submit}
          onVersion={changeVersion}
          onCandidate={(text) => {
            setQuery(text)
            void runSearch(text, settings.version)
          }}
          onAir={() => void goLive()}
          onBack={() => void goBack()}
          onHide={() => void hideText()}
          onClear={clear}
          onSplit={() => void split()}
          onStep={(delta) => void step(delta)}
          onStepVerse={stepVerse}
          onPick={(index, fromPointer) => {
            void pickLive(index)
            if (fromPointer) focusSearch()
          }}
          onRemove={remove}
          onMove={reorder}
          onClearQueue={clearQueue}
          onClearHistory={() => setHistory([])}
          onImport={importQueue}
          onRestore={() => void restoreQueue()}
          onDiscard={discardSaved}
          onReloadOverlay={reloadOverlay}
          onSettings={() => setShowConfig(true)}
          onFondo={() => setFondo(true)}
        />
      )}
      {fondo && (
        <Apariencia
          settings={settings}
          obs={obs}
          onAir={air.onAir}
          pendiente={appearance.pending}
          captura={captura}
          muestra={shown}
          onSave={save}
          onCapturar={capturar}
          onClose={() => setFondo(false)}
        />
      )}
      {settings.novedades !== NOVEDADES && (
        <Novedades
          onClose={() => {
            save({ novedades: NOVEDADES })
            focusSearch()
          }}
        />
      )}
    </div>
  )
}
