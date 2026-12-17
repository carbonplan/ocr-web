import { OCR_BUCKET_URL, TILED_GEOPARQUET_URL } from '@/lib/config'
import { HazardConfig } from './types'
import { HISTORIC_STORMS_LAYER_ID } from '@/lib/historic-events'

const VERSION = 'v2.0.0'

const OUTPUT =
  process.env.NEXT_PUBLIC_HURRICANE_OUTPUT_URL ??
  `${OCR_BUCKET_URL}/output/hurricane/${VERSION}`

const STORE = `${OUTPUT}/store.icechunk`

const BUILDINGS = `${
  process.env.NEXT_PUBLIC_HURRICANE_OUTPUT_URL ??
  `${TILED_GEOPARQUET_URL}/hurricane/${VERSION}`
}/vector/buildings.geoparquet`

// Saffir-Simpson category edges (1-min sustained wind, mph)
const SAFFIR_SIMPSON = {
  binBoundaries: [0, 39, 74, 96, 111, 130, 157],
  binLabels: ['TD', 'TS', 'CAT 1', 'CAT 2', 'CAT 3', 'CAT 4', 'CAT 5'],
  binShortLabels: ['TD', 'TS', '1', '2', '3', '4', '5'],
  binBadges: true,
  minorBins: [0, 1],
}
// m/s -> mph
const MPH_PER_MS = 2.23694

// Default score bins (percent per year) fit on CONUS buildings; also synced
// from the GeoParquet `bins` metadata when region files load.
const HURRICANE_BINS = [
  0, 0.008, 0.02, 0.035, 0.06, 0.12, 0.17, 0.21, 0.25, 0.28,
]

const hurricane: HazardConfig = {
  id: 'hurricane',
  label: 'Hurricane',
  accentColor: 'teal',
  description:
    'Hurricane risk represents the expected annual loss from tropical cyclone damage, derived from the CHAZ model.',
  colormap: 'teals',
  binBoundaries: HURRICANE_BINS,
  // ead is stored as a fraction per year
  unitScale: 100,
  buildingsMode: 'attributes',
  axisLabel: 'Expected annual loss',
  climateTooltip:
    'Current estimates are based on tropical cyclones downscaled from the ERA5 reanalysis (1981-2019). Future estimates use the median of CHAZ simulations driven by six CMIP6 climate models under SSP3-7.0.',
  // declaring v3 skips the render layer's 404ing probes for v2 metadata
  rasterOptions: {
    zarrVersion: 3,
  },
  // ead is the rendered band; group "point" carries the curves and recurrence
  // bands the detail query reads (see lib/chaz-query.ts)
  datasets: {
    current: {
      source: STORE,
      store: 'icechunk',
      variable: 'ead_2000',
    },
    future: {
      fut1: {
        source: STORE,
        store: 'icechunk',
        variable: 'ead_2050',
      },
      fut2: {
        source: STORE,
        store: 'icechunk',
        variable: 'ead_2090',
      },
    },
  },
  timePeriodLabels: {
    current: '1981-2019',
    future: {
      fut1: '2041-2060',
      fut2: '2081-2100',
    },
  },
  vector: {
    version: VERSION,
    buildings: BUILDINGS,
    regions: `${OUTPUT}/vector/regions`,
    regionsExtension: 'geoparquet',
    statsBase: `${OUTPUT}/vector/region-analysis`,
    detailColumns: [],
    downloadColumns: [
      'ead_2000',
      'ead_2050',
      'ead_2090',
      'ead_lower_2000',
      'ead_upper_2000',
      'ead_lower_2050',
      'ead_upper_2050',
      'ead_lower_2090',
      'ead_upper_2090',
    ],
  },
  mapLayers: [
    {
      id: 'annual_loss',
      unit: '%',
      binBoundaries: HURRICANE_BINS,
      // ead is stored as a fraction per year
      unitScale: 100,
    },
    {
      id: 'wind_speed',
      variable: {
        current: 'wind_speed_2000',
        future: {
          fut1: 'wind_speed_2050',
          fut2: 'wind_speed_2090',
        },
      },
      axisLabel: 'Wind speed',
      unit: 'mph',
      unitScale: MPH_PER_MS,
      ...SAFFIR_SIMPSON,
      customColormap: true,
      selector: {
        dim: 'return_period',
        values: [10, 25, 50, 100, 250, 1000],
        defaultValue: 100,
      },
    },
    {
      id: HISTORIC_STORMS_LAYER_ID,
      kind: 'events',
      axisLabel: 'Wind speed',
      unit: 'mph',
      unitScale: MPH_PER_MS,
      ...SAFFIR_SIMPSON,
      customColormap: true,
    },
  ],
}

export default hurricane
