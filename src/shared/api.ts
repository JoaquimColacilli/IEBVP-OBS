import type {
  AirState,
  AppearanceState,
  AppInfo,
  BookInfo,
  AutoConfigureResult,
  CameraSource,
  ObsSettings,
  ObsState,
  OverlayState,
  Passage,
  QueueItem,
  SavedQueue,
  SearchResult,
  Settings,
  UpdateState,
  VersionInfo
} from './types'

export type Unsubscribe = () => void

export interface VersiculosApi {
  settings: {
    get(): Promise<Settings>
    set(patch: Partial<Settings>): Promise<Settings>
  }
  versions: {
    list(): Promise<VersionInfo[]>
  }
  bible: {
    search(query: string, version?: string): Promise<SearchResult>
    searchMany(queries: string[], version?: string): Promise<SearchResult[]>
    books(version?: string): Promise<BookInfo[]>
  }
  obs: {
    state(): Promise<ObsState>
    connect(obs?: ObsSettings): Promise<ObsState>
    disconnect(): Promise<ObsState>
    scenes(): Promise<string[]>
    autoconfigure(): Promise<AutoConfigureResult>
    reloadOverlay(): Promise<boolean>
    cameraSources(): Promise<CameraSource[]>
    screenshot(): Promise<string>
  }
  overlay: {
    state(): Promise<OverlayState>
  }
  appearance: {
    state(): Promise<AppearanceState>
  }
  air: {
    state(): Promise<AirState>
    preview(passage: Passage | null): Promise<void>
    show(passage: Passage): Promise<AirState>
    back(): Promise<AirState>
    blank(): Promise<AirState>
    reset(): Promise<AirState>
  }
  app: {
    info(): Promise<AppInfo>
  }
  update: {
    state(): Promise<UpdateState>
    check(): Promise<UpdateState>
    install(): Promise<void>
  }
  window: {
    compact(on: boolean): Promise<void>
  }
  queue: {
    saved(): Promise<SavedQueue | null>
    save(items: QueueItem[]): void
  }
  onObsState(listener: (state: ObsState) => void): Unsubscribe
  onAirState(listener: (state: AirState) => void): Unsubscribe
  onOverlayState(listener: (state: OverlayState) => void): Unsubscribe
  onUpdateState(listener: (state: UpdateState) => void): Unsubscribe
  onSettings(listener: (settings: Settings) => void): Unsubscribe
  onAppearance(listener: (state: AppearanceState) => void): Unsubscribe
}
