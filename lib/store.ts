import { create } from 'zustand'
import { Map } from 'maplibre-gl'
import type { ChazPointData } from './chaz-query'
import type { StormAtPoint } from './historic-events/storm-tracks'
import type { FireAtPoint } from './historic-events/fire-perimeters'
import type { FloodEvent, FloodSource } from './historic-events/flood-history'
import {
  Location,
  Building,
  BuildingProperties,
  Coordinates,
  GeographyKey,
  GeographyTarget,
} from '../types/location'
import { LAYERS } from './config'
import { binBoundariesFromMetadata, loadHazardBins } from './region-lookup'
import {
  DEFAULT_HAZARD,
  RISKS,
  RISK_LAYER_ID,
  getMapLayer,
  HazardId,
  HazardConfig,
  FutureWindow,
  SelectorDimension,
} from './hazards'
import {
  clearSelectedBuildingUrl,
  updateHazardUrl,
  updateMapViewUrl,
} from './url-utils'

const DEFAULT_SELECTOR_VALUES = Object.fromEntries(
  Object.values(RISKS).flatMap((config: HazardConfig) =>
    (config.mapLayers ?? []).flatMap((layer) =>
      layer.selector ? [[layer.selector.dim, layer.selector.defaultValue]] : [],
    ),
  ),
) as Record<SelectorDimension, number>

export type BuildingQueryState =
  | { status: 'idle' | 'loading' | 'error' }
  | {
      status: 'success'
      value: number
      detail?: ChazPointData
      // a point's store values, by building column, in store units
      values?: BuildingProperties
    }

export type HistoricEventsState =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'success'; kind: 'storms'; events: StormAtPoint[] }
  | {
      status: 'success'
      kind: 'fires'
      events: FireAtPoint[]
    }
  | { status: 'success'; kind: 'floods'; events: FloodEvent[] }

const syncHazardUrl = (get: () => Store) => {
  const { hazard, futureWindow, mapLayer, variant } = get()
  updateHazardUrl(hazard, futureWindow, mapLayer, variant)
}

const sameBins = (a: number[], b: number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i])

const resolvedHazardBins: Partial<Record<HazardId, number[]>> = {}

const withRiskBinBoundaries = (
  config: HazardConfig,
  binBoundaries: number[],
): HazardConfig => ({
  ...config,
  binBoundaries,
  mapLayers: config.mapLayers?.map((layer) =>
    !layer.variable && layer.kind !== 'events'
      ? { ...layer, binBoundaries }
      : layer,
  ),
})

const configWithResolvedBins = (hazard: HazardId): HazardConfig => {
  const base = RISKS[hazard]
  const resolved = resolvedHazardBins[hazard]
  return resolved ? withRiskBinBoundaries(base, resolved) : base
}

const syncHazardBins = (
  hazard: HazardId,
  set: (partial: Partial<Store>) => void,
  get: () => Store,
) => {
  if (resolvedHazardBins[hazard]) return
  const base = RISKS[hazard]
  loadHazardBins(base)
    .then((allBins) => {
      if (!allBins) return
      const variable = base.datasets.current.variable
      const bins = binBoundariesFromMetadata(allBins[variable], base.unitScale)
      if (!bins) return
      resolvedHazardBins[hazard] = bins
      if (get().hazard !== hazard) return
      const { riskConfig, mapLayer } = get()
      if (sameBins(riskConfig.binBoundaries, bins)) return
      const nextConfig = withRiskBinBoundaries(riskConfig, bins)
      const activeLayer = getMapLayer(nextConfig, mapLayer)
      const showsRiskQuantity =
        !activeLayer?.variable && activeLayer?.kind !== 'events'
      set({
        riskConfig: nextConfig,
        ...(showsRiskQuantity
          ? {
              colorLimits: {
                bounds: [bins[0], bins[bins.length - 1]],
                binBoundaries: [...bins],
              },
            }
          : {}),
      })
    })
    .catch(() => undefined)
}

type Store = {
  map: Map | null
  setMap: (map: Map | null) => void
  selectedLocation: Location | null
  setSelectedLocation: (location: Location | null) => void
  satellite: boolean
  setSatellite: (satellite: boolean) => void
  selectedBuilding: Building | null
  setSelectedBuilding: (building: Building) => void
  // a clicked map point standing in for a building; mutually exclusive with
  // selectedBuilding
  selectedArea: Coordinates | null
  setSelectedArea: (area: Coordinates | null) => void
  // where the region panel describes: the selection, or else the map center;
  // 'pending' while a selected building's block GEOID is read
  geographyTarget: GeographyTarget | 'pending' | null
  setGeographyTarget: (target: GeographyTarget | 'pending' | null) => void
  // the selection alone, whose regions the downloads offer
  selectionTarget: GeographyTarget | 'pending' | null
  setSelectionTarget: (target: GeographyTarget | 'pending' | null) => void
  // the region outlined on the map
  geographyHighlight: { level: GeographyKey; geoid: string } | null
  setGeographyHighlight: (
    highlight: { level: GeographyKey; geoid: string } | null,
  ) => void
  timePeriod: 'current' | 'future'
  setTimePeriod: (timePeriod: 'current' | 'future') => void
  hazard: HazardId
  setHazard: (hazard: HazardId) => void
  futureWindow: FutureWindow
  setFutureWindow: (futureWindow: FutureWindow) => void
  // an option id of riskConfig.variants; null for the hazard's default
  variant: string | null
  setVariant: (variant: string | null) => void
  // RISK_LAYER_ID for the risk view, or a HazardMapLayer id
  mapLayer: string
  setMapLayer: (mapLayer: string) => void
  selectorValues: Record<SelectorDimension, number>
  setSelectorValues: (
    update: Partial<Record<SelectorDimension, number>>,
  ) => void
  buildingQuery: BuildingQueryState
  setBuildingQuery: (buildingQuery: BuildingQueryState) => void
  // historic storms or fires at the selected point, per the active hazard
  historicEvents: HistoricEventsState
  setHistoricEvents: (historicEvents: HistoricEventsState) => void
  // SID, MTBS event id, or flood event id hovered in the sidebar list
  hoveredEventId: string | null
  setHoveredEventId: (id: string | null) => void
  // which flood record source the previous floods map draws
  floodSource: FloodSource
  setFloodSource: (floodSource: FloodSource) => void
  // event clicked in the sidebar list or on the map, drawn as if hovered; a
  // storm's modeled wind field is drawn too
  selectedEventId: string | null
  setSelectedEventId: (id: string | null) => void
  sidebarWidth: number
  setSidebarWidth: (width: number) => void
  riskConfig: HazardConfig
  colorLimits: {
    bounds: [number, number]
    binBoundaries: number[]
  }
  setColorLimits: (colorLimits: {
    bounds: [number, number]
    binBoundaries: number[]
  }) => void
  mapLoading: boolean
  setMapLoading: (mapLoading: boolean) => void
  zarrLoading: boolean
  setZarrLoading: (zarrLoading: boolean) => void
  reverseGeocodeLoading: boolean
  setReverseGeocodeLoading: (reverseGeocodeLoading: boolean) => void
  advancedMode: boolean
  toggleAdvancedMode: () => void
  clearSelections: () => void
}

export const useStore = create<Store>((set, get) => ({
  map: null,
  setMap: (map) => {
    set({ map })
    // the initial hazard's bins; later hazards sync in setHazard
    if (map) syncHazardBins(get().hazard, set, get)
  },
  selectedLocation: null,
  setSelectedLocation: (location) => set({ selectedLocation: location }),
  satellite: false,
  setSatellite: (satellite) => set({ satellite }),
  selectedBuilding: null,
  setSelectedBuilding: (building) =>
    set({ selectedBuilding: building, selectedArea: null }),
  selectedArea: null,
  setSelectedArea: (area) =>
    set({ selectedArea: area, selectedBuilding: null }),
  geographyTarget: null,
  setGeographyTarget: (geographyTarget) => set({ geographyTarget }),
  selectionTarget: null,
  setSelectionTarget: (selectionTarget) => set({ selectionTarget }),
  geographyHighlight: null,
  setGeographyHighlight: (geographyHighlight) => set({ geographyHighlight }),
  timePeriod: 'current',
  setTimePeriod: (timePeriod) => set({ timePeriod }),
  hazard: DEFAULT_HAZARD,
  setHazard: (hazard) => {
    if (hazard === get().hazard) return
    const config = configWithResolvedBins(hazard)
    set({
      hazard,
      timePeriod: config.datasets[get().timePeriod]
        ? get().timePeriod
        : 'current', // fallback to current if future unavailable
      riskConfig: config,
      mapLayer: RISK_LAYER_ID,
      colorLimits: {
        bounds: [
          config.binBoundaries[0],
          config.binBoundaries[config.binBoundaries.length - 1],
        ],
        binBoundaries: [...config.binBoundaries],
      },
      buildingQuery: { status: 'idle' },
      historicEvents: { status: 'idle' },
      hoveredEventId: null,
      selectedEventId: null,
    })
    syncHazardUrl(get)
    syncHazardBins(hazard, set, get)
  },
  futureWindow: 'fut1',
  setFutureWindow: (futureWindow) => {
    set({ futureWindow })
    syncHazardUrl(get)
  },
  variant: null,
  setVariant: (variant) => {
    set({ variant })
    syncHazardUrl(get)
  },
  mapLayer: RISK_LAYER_ID,
  selectorValues: DEFAULT_SELECTOR_VALUES,
  setSelectorValues: (values) =>
    set({ selectorValues: { ...get().selectorValues, ...values } }),
  setMapLayer: (mapLayer) => {
    if (mapLayer === get().mapLayer) return
    const config = get().riskConfig
    const layer = getMapLayer(config, mapLayer)
    const bins = layer ? layer.binBoundaries : config.binBoundaries
    set({
      mapLayer,
      colorLimits: {
        bounds: [bins[0], bins[bins.length - 1]],
        binBoundaries: [...bins],
      },
      selectedEventId: null,
    })
    syncHazardUrl(get)
  },
  buildingQuery: { status: 'idle' },
  setBuildingQuery: (buildingQuery) => set({ buildingQuery }),
  historicEvents: { status: 'idle' },
  setHistoricEvents: (historicEvents) => set({ historicEvents }),
  hoveredEventId: null,
  setHoveredEventId: (hoveredEventId) => set({ hoveredEventId }),
  floodSource: 'satellite',
  setFloodSource: (floodSource) => set({ floodSource, selectedEventId: null }),
  selectedEventId: null,
  setSelectedEventId: (selectedEventId) => set({ selectedEventId }),
  sidebarWidth: 0,
  setSidebarWidth: (width) => set({ sidebarWidth: width }),
  riskConfig: RISKS[DEFAULT_HAZARD],
  colorLimits: {
    bounds: [
      RISKS[DEFAULT_HAZARD].binBoundaries[0],
      RISKS[DEFAULT_HAZARD].binBoundaries[
        RISKS[DEFAULT_HAZARD].binBoundaries.length - 1
      ],
    ],
    binBoundaries: [...RISKS[DEFAULT_HAZARD].binBoundaries],
  },
  setColorLimits: (colorLimits) => set({ colorLimits: colorLimits }),
  mapLoading: false,
  setMapLoading: (mapLoading) => set({ mapLoading }),
  zarrLoading: false,
  setZarrLoading: (zarrLoading) => set({ zarrLoading }),
  reverseGeocodeLoading: false,
  setReverseGeocodeLoading: (reverseGeocodeLoading) =>
    set({ reverseGeocodeLoading }),
  advancedMode: process.env.NEXT_PUBLIC_ADVANCED_MODE === 'true',
  toggleAdvancedMode: () =>
    set((state) => ({ advancedMode: !state.advancedMode })),
  clearSelections: () => {
    set({
      selectedLocation: null,
      selectedBuilding: null,
      selectedArea: null,
      buildingQuery: { status: 'idle' },
      historicEvents: { status: 'idle' },
      hoveredEventId: null,
      selectedEventId: null,
      selectionTarget: null,
    })
    clearSelectedBuildingUrl()
    const { map } = get()
    if (map) {
      map.removeFeatureState({
        source: LAYERS.buildings.sourceId,
        sourceLayer: LAYERS.buildings.layerName,
      })
      const center = map.getCenter()
      const zoom = map.getZoom()
      updateMapViewUrl({
        lat: center.lat,
        lng: center.lng,
        zoom: zoom,
      })
      set({
        geographyTarget: { kind: 'point', lng: center.lng, lat: center.lat },
      })
    }
  },
}))
