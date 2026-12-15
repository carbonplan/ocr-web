import * as current from 'tiled-geoparquet/tiles'
import * as next from 'tiled-geoparquet-0.2/tiles'
import type { HazardVectorData } from '@/lib/hazards'

// Each tiled-geoparquet layout has its own reader, and each reader serves its
// own URL scheme, so buildings files of both layouts work side by side.
export const buildingTiles = (
  vector: Pick<HazardVectorData, 'buildingsLayout'>,
) => (vector.buildingsLayout === '0.2.0' ? next : current)

export const BUILDING_PROTOCOLS = [current.PROTOCOL, next.PROTOCOL]

export const registerBuildingProtocols = (
  maplibre: Parameters<typeof current.registerProtocol>[0] &
    Parameters<typeof next.registerProtocol>[0],
) => {
  current.registerProtocol(maplibre)
  next.registerProtocol(maplibre)
}
