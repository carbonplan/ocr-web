import { queryStorePoint, readPointLayers } from './store-point'
import type { StoreRef } from './zarr-point'

// Point reader for the hurricane store's `point` group, which packs every
// period's scalars, return-level curves, and GCM wind bounds into one
// (layer, lat, lon) array so a click reads a single chunk.

export type ChazPointData = {
  // fractions per year (multiply by unitScale for display)
  ead: number | null
  eadLower: number | null
  eadUpper: number | null
  // years between threshold exceedances
  rpExceed33: number | null
  rpExceed50: number | null
  // aligned along the return_period dimension
  returnPeriods: number[]
  damageFraction: (number | null)[]
  windSpeed: (number | null)[]
  // min/max across the GCM members; null when the period has no member spread
  windSpeedLower: (number | null)[] | null
  windSpeedUpper: (number | null)[] | null
}

// null when the point falls outside the grid or has no values for `period`
export const queryChazPoint = async (
  ref: StoreRef,
  period: string,
  lngLat: [number, number],
): Promise<ChazPointData | null> => {
  const layers = await readPointLayers(ref)
  if (!layers) return null

  const windPrefix = `wind_speed_${period}_`
  const returnPeriods = layers
    .filter((name) => name.startsWith(windPrefix))
    .map((name) => Number(name.slice(windPrefix.length)))

  const scalars = [
    `ead_${period}`,
    `ead_lower_${period}`,
    `ead_upper_${period}`,
    `rp_exceed_33_${period}`,
    `rp_exceed_50_${period}`,
  ]
  const curves = returnPeriods.flatMap((t) => [
    `damage_fraction_${period}_${t}`,
    `wind_speed_${period}_${t}`,
  ])
  const hasBounds =
    returnPeriods.length > 0 &&
    layers.includes(`wind_speed_lower_${period}_${returnPeriods[0]}`)
  const bounds = hasBounds
    ? returnPeriods.flatMap((t) => [
        `wind_speed_lower_${period}_${t}`,
        `wind_speed_upper_${period}_${t}`,
      ])
    : []

  const values = await queryStorePoint(
    ref,
    [...scalars, ...curves, ...bounds],
    lngLat,
  )
  if (Object.values(values).every((v) => v === null)) return null

  return {
    ead: values[`ead_${period}`],
    eadLower: values[`ead_lower_${period}`],
    eadUpper: values[`ead_upper_${period}`],
    rpExceed33: values[`rp_exceed_33_${period}`],
    rpExceed50: values[`rp_exceed_50_${period}`],
    returnPeriods,
    damageFraction: returnPeriods.map(
      (t) => values[`damage_fraction_${period}_${t}`],
    ),
    windSpeed: returnPeriods.map((t) => values[`wind_speed_${period}_${t}`]),
    windSpeedLower: hasBounds
      ? returnPeriods.map((t) => values[`wind_speed_lower_${period}_${t}`])
      : null,
    windSpeedUpper: hasBounds
      ? returnPeriods.map((t) => values[`wind_speed_upper_${period}_${t}`])
      : null,
  }
}
