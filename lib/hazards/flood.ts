import { OCR_BUCKET_URL, TILED_GEOPARQUET_URL } from '@/lib/config'
import { HazardConfig } from './types'
import { HISTORIC_FLOODS_LAYER_ID } from '@/lib/historic-events'

const VERSION = 'v2.0.0'

// Default score bins (percent); also synced from the GeoParquet `bins` metadata
// when region files load.
const FLOOD_BINS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]

// Store order of the `driver` dimension and of dominant_driver's classes.
export const FDP_DRIVERS = [
  { label: '100-yr floodplain', short: 'FP' },
  { label: 'Distance to stream', short: 'DIST' },
  { label: 'Elevation', short: 'ELEV' },
  { label: 'Height above drainage', short: 'HAND' },
  { label: 'Land cover', short: 'LC' },
  { label: 'Profile curvature', short: 'CURV' },
  { label: 'Hydric soils', short: 'SOIL' },
  { label: 'Wetness index', short: 'TWI' },
  { label: 'Channelization', short: 'CHAN' },
  { label: 'Road density', short: 'ROAD' },
  { label: 'Max 3-day precip', short: 'PRCP' },
]

const DRIVER_INDICES = FDP_DRIVERS.map((_, i) => i)

const OUTPUT =
  process.env.NEXT_PUBLIC_FLOOD_OUTPUT_URL ??
  `${OCR_BUCKET_URL}/output/flood/${VERSION}`

const VECTOR = `${
  process.env.NEXT_PUBLIC_FLOOD_OUTPUT_URL ??
  `${TILED_GEOPARQUET_URL}/flood/${VERSION}`
}/vector`

const flood: HazardConfig = {
  id: 'flood',
  label: 'Flood',
  accentColor: 'blue',
  description:
    'Flood risk is the modeled probability that a location has suffered flood damage, from a refit of the USGS random-forest model.',
  climateTooltip:
    'Current estimates are from models trained on flood damage events reported between 2006 and 2025, one per HUC-2 watershed across the contiguous U.S.',
  colormap: 'blues',
  binBoundaries: FLOOD_BINS,
  hideZeroScore: true,
  // fdp is stored as a probability in [0, 1]
  unitScale: 100,
  buildingsMode: 'attributes',
  axisLabel: 'Flood damage probability',
  rasterOptions: {
    zarrVersion: 3,
  },
  // the model carries no climate scenario dimension
  datasets: {
    current: {
      source: `${OUTPUT}/store.icechunk`,
      store: 'icechunk',
      variable: 'fdp',
    },
  },
  timePeriodLabels: {
    current: '2006-2025',
  },
  vector: {
    version: VERSION,
    buildings: `${VECTOR}/buildings.geoparquet`,
    regions: `${VECTOR}/regions`,
    regionsExtension: 'geoparquet',
    statsBase: `${OUTPUT}/vector/region-analysis`,
    detailColumns: [],
    downloadColumns: ['fdp'],
  },
  mapLayers: [
    {
      id: 'fdp',
      unit: '%',
      unitScale: 100,
      binBoundaries: FLOOD_BINS,
    },
    {
      id: 'fdp_se',
      variable: 'fdp_se',
      axisLabel: 'Standard error',
      unit: '%',
      unitScale: 100,
      // CONUS spans ~2.7 to 7 (99.9th percentile); starting below the minimum
      // keeps the lowest watersheds off the ramp's near-background end
      binBoundaries: [2, 7],
      continuous: true,
      colormap: 'cool',
    },
    {
      id: 'contribution',
      variable: 'contribution',
      axisLabel: 'Δ Probability',
      unit: '%',
      unitScale: 100,
      binBoundaries: [-15, 15],
      continuous: true,
      colormap: 'orangeblue',
      selector: { dim: 'driver', values: DRIVER_INDICES, defaultValue: 0 },
    },
    {
      id: HISTORIC_FLOODS_LAYER_ID,
      kind: 'events',
      axisLabel: 'Flood year',
      unit: '',
      unitScale: 1,
      binBoundaries: [2000, 2005, 2010, 2015, 2020],
      customColormap: true,
    },
  ],
}

export default flood
