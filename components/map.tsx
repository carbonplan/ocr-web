import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/router'
import {
  Map,
  LngLat,
  addProtocol,
  removeProtocol,
  LayerSpecification,
  SourceSpecification,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Protocol } from 'pmtiles'
import {
  BUILDING_PROTOCOLS,
  buildingTiles,
  registerBuildingProtocols,
} from '@/lib/building-tiles'
import { Box, useThemeUI } from 'theme-ui'
import { useBreakpointIndex } from '@theme-ui/match-media'
import { useMapTheme } from '../hooks/useMapTheme'
import { useStore } from '../lib/store'
import { useBuildingUtils } from '@/hooks/useBuildingUtils'
import { useBuildingQuery } from '@/hooks/useBuildingQuery'
import { useHistoricEvents } from '@/hooks/useHistoricEvents'
import {
  Buildings,
  RegionHighlight,
  SelectionMarker,
  SatelliteLayer,
  HillshadeLayer,
  ZarrLayer,
  StormTracks,
  StormSwath,
  FirePerimeters,
  FloodReports,
  FloodSatellite,
  FloodNews,
  MapControls,
  useMapControlStyles,
} from './'
import { LAYERS } from '@/lib/config'
import { ensureSourceLoaded } from '@/lib/map-utils'
import { getRiskSources, insertRiskLayers } from '@/lib/risk-layers'
import { prefetchRegions } from '@/lib/region-lookup'
import {
  getMapViewFromQuery,
  updateMapViewUrl,
  getSelectionCoordinatesFromQuery,
  getAreaCoordinatesFromQuery,
  getHazardFromQuery,
} from '@/lib/url-utils'
import {
  DEFAULT_HAZARD,
  RISK_LAYER_ID,
  RISKS,
  isEventsLayer,
  isHazardId,
} from '@/lib/hazards'

// Open the linked hazard's buildings and region files while the page
// hydrates, before the map asks for tiles or regions.
if (typeof window !== 'undefined') {
  const linked = new URLSearchParams(window.location.search).get('hazard')
  const hazard = RISKS[linked && isHazardId(linked) ? linked : DEFAULT_HAZARD]
  buildingTiles(hazard.vector).prefetch(hazard.vector.buildings)
  prefetchRegions(hazard)
}

const MapComponent = () => {
  const router = useRouter()
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useStore((state) => state.map)
  const setMap = useStore((state) => state.setMap)
  const setMapLoading = useStore((state) => state.setMapLoading)
  const sidebarWidth = useStore((state) => state.sidebarWidth)
  const selectedBuilding = useStore((state) => state.selectedBuilding)
  const clearSelections = useStore((state) => state.clearSelections)
  const mapLayer = useStore((state) => state.mapLayer)
  const buildingsMode = useStore((state) => state.riskConfig.buildingsMode)
  const eventsLayer = useStore((state) =>
    isEventsLayer(state.riskConfig, state.mapLayer),
  )
  const [styleLoaded, setStyleLoaded] = useState(false)
  const index = useBreakpointIndex({ defaultIndex: 2 })
  const { theme } = useThemeUI()

  const getInitialZoom = useCallback((): number => {
    const width = window.innerWidth
    const sidebarBreakpoint = theme?.breakpoints?.[1] ?? '64em'
    const hasSidebar = window.matchMedia(
      `(min-width: ${sidebarBreakpoint})`,
    ).matches
    const mapWidth = hasSidebar ? width * (2 / 3) : width
    return Math.log2(mapWidth) - 6.3
  }, [theme.breakpoints])

  const mapLayers = useMapTheme()
  const mapControlStyles = useMapControlStyles()
  useBuildingQuery()
  useHistoricEvents()
  const setGeographyTarget = useStore((state) => state.setGeographyTarget)
  const { highlightBuildingAtLocation, selectArea } = useBuildingUtils()

  const updateGeographies = useCallback(() => {
    if (!map) return
    const center = map.getCenter()
    setGeographyTarget({ kind: 'point', lng: center.lng, lat: center.lat })
  }, [map, setGeographyTarget])

  useEffect(() => {
    if (!map) return
    const padding =
      index < 2 ? { bottom: window.innerHeight / 2 } : { bottom: 0 }
    map.setPadding(padding)
  }, [map, index])

  useEffect(() => {
    if (!mapContainer.current || !router.isReady) {
      return
    }
    setMapLoading(true)
    const protocol = new Protocol()
    addProtocol('pmtiles', protocol.tile)
    registerBuildingProtocols({ addProtocol })

    const queryView = getMapViewFromQuery(router.query)
    const initialView = queryView || {
      lat: 39.83,
      lng: -97.58,
      zoom: getInitialZoom(),
    }

    const sources: Record<string, SourceSpecification> = {
      basemap: {
        type: 'vector',
        url: 'pmtiles://https://carbonplan-maps.s3.us-west-2.amazonaws.com/basemaps/pmtiles/global.pmtiles',
        attribution:
          '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org">OpenStreetMap</a>',
      },
      // the store may not hold the linked hazard yet; Buildings follows it after
      ...getRiskSources(
        RISKS[getHazardFromQuery(router.query)?.hazard ?? DEFAULT_HAZARD],
      ),
    }

    const orderedLayers = insertRiskLayers(mapLayers)

    const newMap = new Map({
      container: mapContainer.current,
      style: {
        version: 8,
        glyphs:
          'https://carbonplan-maps.s3.us-west-2.amazonaws.com/basemaps/fonts/{fontstack}/{range}.pbf',
        sources,
        layers: orderedLayers,
        projection: { type: 'globe' },
      },
      center: [initialView.lng, initialView.lat],
      zoom: initialView.zoom,
      transformConstrain: (center, zoom) => {
        const sw = [-135, 20]
        const ne = [-65, 55]
        const minZoom = 2
        const maxZoom = 20
        return {
          center: new LngLat(
            Math.max(sw[0], Math.min(ne[0], center.lng)),
            Math.max(sw[1], Math.min(ne[1], center.lat)),
          ),
          zoom: Math.max(minZoom, Math.min(maxZoom, zoom)),
        }
      },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    })
    newMap.touchZoomRotate.disableRotation()

    const handleLoadingOn = () => {
      setMapLoading(true)
    }

    const handleLoadingOff = () => {
      setMapLoading(false)
    }

    const handleStyleLoad = () => {
      setStyleLoaded(true)
    }

    newMap.on('dataloading', handleLoadingOn)
    newMap.on('idle', handleLoadingOff)
    newMap.once('styledata', handleStyleLoad)

    setMap(newMap)

    return () => {
      newMap.off('dataloading', handleLoadingOn)
      newMap.off('idle', handleLoadingOff)
      newMap.remove()
      removeProtocol('pmtiles')
      BUILDING_PROTOCOLS.forEach(removeProtocol)
      setMap(null)
      setStyleLoaded(false)
    }
  }, [router.isReady])

  useEffect(() => {
    if (!map) return
    if (!router.isReady) return

    const selectionCoordinates = getSelectionCoordinatesFromQuery(router.query)
    const areaCoordinates = getAreaCoordinatesFromQuery(router.query)
    if (selectionCoordinates) {
      map.jumpTo({
        center: [selectionCoordinates.lng, selectionCoordinates.lat],
        zoom: 16,
      })
    } else if (areaCoordinates) {
      // area selections describe coarse raster cells, so land well zoomed out
      map.jumpTo({
        center: [areaCoordinates.lng, areaCoordinates.lat],
        zoom: 9,
      })
    }
  }, [map, router.isReady, router.query])

  useEffect(() => {
    if (!map || !styleLoaded) return
    const handleMoveEnd = () => {
      const center = map.getCenter()
      const zoom = map.getZoom()
      updateMapViewUrl({
        lat: center.lat,
        lng: center.lng,
        zoom: zoom,
      })
      if (!selectedBuilding) {
        updateGeographies()
      }
    }
    map.on('moveend', handleMoveEnd)
    return () => {
      map.off('moveend', handleMoveEnd)
    }
  }, [map, styleLoaded, selectedBuilding, updateGeographies])

  // initial region query
  useEffect(() => {
    if (!map) return
    updateGeographies()
  }, [map, updateGeographies])

  useEffect(() => {
    if (!map) return
    const currentStyle = map.getStyle()
    if (!currentStyle) return
    const newStyle = { ...currentStyle }
    map.setStyle(newStyle, { diff: true })
    const updateLayerProps = (layerId: string, spec: LayerSpecification) => {
      if (spec.paint) {
        for (const [key, value] of Object.entries(spec.paint)) {
          map.setPaintProperty(layerId, key, value)
        }
      }
    }
    mapLayers.forEach((layerSpec) => updateLayerProps(layerSpec.id, layerSpec))
  }, [mapLayers, map])

  const restoredSelection = useRef(false)

  useEffect(() => {
    if (!map || !router.isReady || restoredSelection.current) return
    restoredSelection.current = true

    const areaCoordinates = getAreaCoordinatesFromQuery(router.query)
    if (areaCoordinates) {
      const initArea = async () => {
        await ensureSourceLoaded(map, LAYERS.buildings.sourceId)
        selectArea(areaCoordinates.lng, areaCoordinates.lat)
      }
      initArea()
      return
    }

    const selectionCoordinates = getSelectionCoordinatesFromQuery(router.query)
    if (!selectionCoordinates) return
    const { lat, lng } = selectionCoordinates

    const init = async () => {
      await ensureSourceLoaded(map, LAYERS.buildings.sourceId)
      const found = highlightBuildingAtLocation(lng, lat)
      if (!found) {
        clearSelections()
        updateGeographies()
      }
    }
    init()
  }, [
    map,
    router.isReady,
    router.query,
    highlightBuildingAtLocation,
    selectArea,
    clearSelections,
    updateGeographies,
  ])

  return (
    <Box
      ref={mapContainer}
      sx={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: sidebarWidth,
        ...mapControlStyles,
      }}
    >
      {map && styleLoaded && (
        <>
          <MapControls />
          <SatelliteLayer />
          <HillshadeLayer />
          {(mapLayer !== RISK_LAYER_ID || buildingsMode === 'query') &&
            !eventsLayer && <ZarrLayer />}
          <RegionHighlight />
          <StormSwath />
          <StormTracks />
          <FirePerimeters />
          <FloodReports />
          <FloodSatellite />
          <FloodNews />
          <Buildings />
          <SelectionMarker />
        </>
      )}
    </Box>
  )
}

export default MapComponent
