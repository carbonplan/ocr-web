import { OCR_BUCKET_URL } from '@/lib/config'
import { HazardConfig } from './types'
import fire from './fire'
import { HISTORIC_STORMS_LAYER_ID } from '@/lib/historic-events'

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

const CHAZ_BASE =
  process.env.NEXT_PUBLIC_WIND_ZARR_BASE ??
  'https://carbonplan-ocr.s3.amazonaws.com/ocr-explore/CHAZ/processed'

// placeholder: no hurricane outputs are published yet
const OUTPUT = `${OCR_BUCKET_URL}/output/hurricane/v0.0.0`

const chazUrl = (id: string) => `${CHAZ_BASE}/${id}`

const hurricane: HazardConfig = {
  id: 'hurricane',
  label: 'Hurricane',
  accentColor: 'teal',
  description:
    'Hurricane risk represents the expected annual loss from tropical cyclone damage, derived from the CHAZ model.',
  colormap: 'teals',
  // same score bins as fire (percent per year)
  binBoundaries: [0, 0.01, 0.02, 0.035, 0.06, 0.1, 0.2, 0.5, 1, 3],
  // ead is stored as a fraction per year
  unitScale: 100,
  buildingsMode: 'query',
  axisLabel: 'Expected annual loss',
  climateTooltip:
    'Current estimates are based on tropical cyclones downscaled from the ERA5 reanalysis (1981-2019). Future estimates use the median of CHAZ simulations driven by six CMIP6 climate models under SSP3-7.0.',
  // declaring v3 skips the render layer's 404ing probes for v2 metadata
  rasterOptions: {
    zarrVersion: 3,
  },
  // ead is the rendered band; the same stores carry the curves and recurrence
  // bands the building query reads (see lib/chaz-query.ts)
  datasets: {
    current: {
      source: chazUrl('chaz_conus_v2_ERA5_points'),
      variable: 'ead',
    },
    future: {
      fut1: {
        source: chazUrl('chaz_conus_v2_ssp370_fut1_CRH_median_points'),
        variable: 'ead',
      },
      fut2: {
        source: chazUrl('chaz_conus_v2_ssp370_fut2_CRH_median_points'),
        variable: 'ead',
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
  // no wind building outputs yet: fire's footprints, without its columns
  vector: {
    version: fire.vector.version,
    buildings: fire.vector.buildings,
    statsBase: `${OUTPUT}/vector/region-analysis`,
    detailColumns: [],
    downloadColumns: [],
  },
  mapLayers: [
    {
      id: 'annual_loss',
      unit: '%',
      // same score bins as fire (percent per year)
      binBoundaries: [0, 0.01, 0.02, 0.035, 0.06, 0.1, 0.2, 0.5, 1, 3],
      // ead is stored as a fraction per year
      unitScale: 100,
    },
    {
      id: 'wind_speed',
      variable: 'wind_speed',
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
