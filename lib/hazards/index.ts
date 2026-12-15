import fire from './fire'
import flood from './flood'
import hurricane from './hurricane'
import {
  HazardConfig,
  HazardDataset,
  HazardMapLayer,
  HazardSelection,
  VARIANT_TOKEN,
} from './types'

export * from './types'

export const RISKS = {
  fire,
  hurricane,
  flood,
} as const satisfies Record<string, HazardConfig>

export type HazardId = keyof typeof RISKS

export const DEFAULT_HAZARD: HazardId = 'fire'

export const HAZARD_IDS = Object.keys(RISKS) as HazardId[]

export const isHazardId = (value: string): value is HazardId => value in RISKS

export const RISK_LAYER_ID = 'risk'

export const getMapLayer = (
  config: HazardConfig,
  id: string,
): HazardMapLayer | null =>
  id === RISK_LAYER_ID
    ? null
    : (config.mapLayers?.find((layer) => layer.id === id) ?? null)

export const isEventsLayer = (config: HazardConfig, id: string): boolean =>
  getMapLayer(config, id)?.kind === 'events'

// Store values are in each layer's native units (fraction/yr, m/s); the risk
// view falls back to the hazard's own scale. Every display path scales through
// here so a layer's value never picks up another layer's unit.
export const getUnitScale = (config: HazardConfig, id: string): number =>
  getMapLayer(config, id)?.unitScale ?? config.unitScale

export const toDisplayUnits = (
  config: HazardConfig,
  id: string,
  value: number | null | undefined,
): number | null => (value == null ? null : value * getUnitScale(config, id))

/** The hazard's variant in effect: `variant` when it names one of the hazard's
 * options, else the default; null for a hazard without variants. */
export const resolveVariant = (
  config: HazardConfig,
  variant: string | null,
): string | null => {
  const variants = config.variants
  if (!variants) return null
  return variants.options.some((option) => option.id === variant)
    ? variant
    : variants.defaultId
}

const withVariant = (
  config: HazardConfig,
  variable: string,
  variant: string | null,
): string => {
  const id = resolveVariant(config, variant)
  return id === null ? variable : variable.replaceAll(VARIANT_TOKEN, id)
}

/** The variable layer `id` draws for `selection`: its own, for the selection's
 * time period when it has one per period, else the risk view's dataset variable. */
export const resolveLayerVariable = (
  config: HazardConfig,
  id: string,
  selection: HazardSelection,
): string => {
  const own = getMapLayer(config, id)?.variable
  let variable: string | undefined
  if (typeof own === 'string') variable = own
  else if (selection.timePeriod === 'current') variable = own?.current
  else if (typeof own?.future === 'string') variable = own.future
  else variable = own?.future?.[selection.futureWindow]
  return variable
    ? withVariant(config, variable, selection.variant)
    : resolveHazardDataset(config, selection).variable
}

export const resolveHazardDataset = (
  hazard: HazardConfig,
  selection: HazardSelection,
): HazardDataset => {
  const datasets = hazard.datasets
  if (selection.timePeriod === 'current') return datasets.current
  const future = datasets.future
  if (!future) {
    throw new Error(`No future data available for ${hazard.id}`)
  }
  const dataset =
    'source' in future
      ? (future as HazardDataset)
      : (future as Record<string, HazardDataset>)[selection.futureWindow]
  const variable = withVariant(hazard, dataset.variable, selection.variant)
  return variable === dataset.variable ? dataset : { ...dataset, variable }
}

/** Every variable the hazard's datasets show, across its variants, once each. */
export const getDatasetVariables = (hazard: HazardConfig): string[] => {
  const { current, future } = hazard.datasets
  let futures: HazardDataset[] = []
  if (future && 'source' in future) futures = [future as HazardDataset]
  else if (future)
    futures = Object.values(future as Record<string, HazardDataset>)
  const variants = hazard.variants?.options.map((option) => option.id) ?? [null]
  return [
    ...new Set(
      [current, ...futures].flatMap((d) =>
        variants.map((variant) => withVariant(hazard, d.variable, variant)),
      ),
    ),
  ]
}

/** The building columns map tiles carry for coloring. */
export const getTileVariables = (hazard: HazardConfig): string[] =>
  hazard.buildingsMode === 'attributes' ? getDatasetVariables(hazard) : []

export const getMedianColumn = (variable: string) => `${variable}_median`

export const getHistColumn = (variable: string) => `${variable}_hist`

/** The variables the risk view and the map layers show for `selection`, once each. */
export const getShownVariables = (
  config: HazardConfig,
  selection: HazardSelection,
): string[] => [
  ...new Set([
    resolveHazardDataset(config, selection).variable,
    ...(config.mapLayers ?? [])
      .filter((layer) => layer.variable)
      .map((layer) => resolveLayerVariable(config, layer.id, selection)),
  ]),
]
