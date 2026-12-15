// To add a hazard: create lib/hazards/<name>.ts exporting a HazardConfig and
// register it in lib/hazards/index.ts.

import { ScenarioKey } from '@/types/location'

export type FutureWindow = 'fut1' | 'fut2'

export type HazardSelection = {
  timePeriod: ScenarioKey
  futureWindow: FutureWindow
  // an option id of the hazard's variants; anything else selects its default
  variant: string | null
}

export const VARIANT_TOKEN = '{variant}'

// Alternative versions of a hazard's projections, shown one at a time.
// VARIANT_TOKEN in a variable name stands for the chosen option's id.
export type HazardVariants = {
  label: string
  tooltip?: string
  options: { id: string; label: string }[]
  defaultId: string
}

export type HazardDataset = {
  source: string
  variable: string
  // 'icechunk' opens source as an Icechunk repo rather than a plain Zarr URL
  store?: 'icechunk'
}

// Only needed for stores whose metadata doesn't fully describe the grid.
export type HazardRasterOptions = {
  fillValue?: number
  bounds?: [number, number, number, number]
  latIsAscending?: boolean
  zarrVersion?: 2 | 3
  // for stores on a projected grid; bounds are then in the store's own units
  proj4?: string
}

// The pipeline's vector outputs. Attributes-mode tiles carry each dataset
// variable, and region files summarize it as `${variable}_median` and
// `${variable}_hist`.
export type HazardVectorData = {
  version: string
  // geoparquet-lod file of building footprints; feature ids are its row
  // numbers, so they differ between files
  buildings: string
  // the tiled-geoparquet layout version of the buildings file; '0.1.0' when
  // absent
  buildingsLayout?: '0.2.0'
  // region GeoParquet: nation.parquet, states.parquet, counties partitioned by
  // state, tracts and blocks by county. Absent while a hazard's regions are
  // still in production.
  regions?: string
  // of the region files; 'parquet' when absent
  regionsExtension?: 'parquet' | 'geoparquet'
  // per-level stats.csv and stats.geojson; where the pipeline publishes them,
  // whether or not they exist yet
  statsBase: string
  // building columns read by row on selection, beyond the dataset variables
  detailColumns: string[]
  // building columns in region downloads
  downloadColumns: string[]
}

export type SelectorDimension = 'return_period' | 'driver'

// Extra dimension the layer's variable is sliced along (e.g. return_period)
export type HazardLayerSelector = {
  dim: SelectorDimension
  values: number[]
  defaultValue: number
}

// An alternate map layer showing the physical quantity rather than the modeled
// loss (e.g. wind speed), read from a different variable in the same stores.
export type HazardMapLayer = {
  id: string
  // 'events' draws a vector overlay of historic events in place of the raster
  kind?: 'raster' | 'events'
  // one per time period when the quantity is stored per climate (e.g. bp_2011, bp_2047)
  variable?:
    | string
    | { current?: string; future?: string | Record<FutureWindow, string> }
  // values are multiplied by unitScale into this unit
  unit: string
  unitScale: number
  binBoundaries: number[]
  binLabels?: string[]
  axisLabel?: string
  customColormap?: boolean
  // with customColormap, draws the colorbar as named badges, one per bin,
  // rather than a bar with labels beneath
  binBadges?: boolean
  // with binBadges, bins (by index) whose names drop, and whose badges
  // narrow, when the names don't all fit
  minorBins?: number[]
  // with minorBins, abbreviated names (by index) for the remaining bins when
  // even those don't fit at full length
  binShortLabels?: string[]
  // in place of the hazard's colormap
  colormap?: string
  // bins are classes (value k in bin k): zero is a class rather than no data,
  // and the colorbar labels classes rather than bin edges
  categorical?: boolean
  // colored along the ramp between binBoundaries' two entries rather than in
  // bins
  continuous?: boolean
  // with continuous, positions values along the ramp by their logarithm;
  // binBoundaries' first entry must then be positive, and values at or below
  // zero are left unpainted
  scale?: 'linear' | 'log'
  // with continuous, values marked on the colorbar; defaults to the ends
  ticks?: number[]
  selector?: HazardLayerSelector
}

export type HazardDatasets = {
  current: HazardDataset
  future?: HazardDataset | Record<FutureWindow, HazardDataset>
}

// Present when the risk view is a measured quantity rather than a 1-10 loss
// score: the results panel shows the value itself and the score bar drops its
// numerals to serve as a plain colorbar.
export type HazardValueDisplay = {
  format: (value: number) => string
}

export type HazardConfig = {
  id: 'fire' | 'flood' | 'hurricane'
  label: string
  accentColor: string
  description: string
  colormap: string
  // bin edges are in display units; unitScale converts raw store values into
  // them (e.g. fraction/yr -> %)
  binBoundaries: number[]
  // omit score 0 from the score bar, legend, and histograms when zero never occurs
  hideZeroScore?: boolean
  unitScale: number
  // 'attributes': buildings colored from the tiles' dataset variables;
  // 'query': buildings transparent, values read from the zarr at their centroid
  buildingsMode: 'attributes' | 'query'
  valueDisplay?: HazardValueDisplay
  axisLabel: string
  climateTooltip?: string
  rasterOptions?: HazardRasterOptions
  datasets: HazardDatasets
  variants?: HazardVariants
  timePeriodLabels: {
    current: string
    future?: string | Record<FutureWindow, string>
  }
  vector: HazardVectorData
  mapLayers?: HazardMapLayer[]
}
