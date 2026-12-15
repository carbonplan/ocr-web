import { useEffect } from 'react'
import { useSelectedPoint } from '@/hooks/useSelectedPoint'
import { useStore, BuildingQueryState } from '@/lib/store'
import {
  RISK_LAYER_ID,
  getShownVariables,
  resolveHazardDataset,
  toDisplayUnits,
} from '@/lib/hazards'
import { queryChazPoint } from '@/lib/chaz-query'
import { queryStorePoint } from '@/lib/store-point'

// Normalizes BuildingQueryState.value to display units.
export const useBuildingQuery = () => {
  const selectedArea = useStore((state) => state.selectedArea)
  const point = useSelectedPoint()
  const riskConfig = useStore((state) => state.riskConfig)
  const timePeriod = useStore((state) => state.timePeriod)
  const futureWindow = useStore((state) => state.futureWindow)
  const variant = useStore((state) => state.variant)
  const setBuildingQuery = useStore((state) => state.setBuildingQuery)

  // an attributes-mode point has no building row: the values on screen are read
  // from the store there instead (hurricane reads all detail layers below)
  useEffect(() => {
    if (
      riskConfig.buildingsMode !== 'attributes' ||
      riskConfig.id === 'hurricane' ||
      !selectedArea
    )
      return
    const selection = { timePeriod, futureWindow, variant }
    const dataset = resolveHazardDataset(riskConfig, selection)
    const columns = getShownVariables(riskConfig, selection)
    let cancelled = false
    setBuildingQuery({ status: 'loading' })
    queryStorePoint(dataset, columns, [selectedArea.lng, selectedArea.lat])
      .then((values) => {
        if (cancelled) return
        const value = toDisplayUnits(
          riskConfig,
          RISK_LAYER_ID,
          values[dataset.variable],
        )
        setBuildingQuery(
          value === null
            ? { status: 'error' }
            : { status: 'success', value, values },
        )
      })
      .catch((error) => {
        if (cancelled) return
        console.error('Point query failed:', error)
        setBuildingQuery({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [
    selectedArea,
    riskConfig,
    timePeriod,
    futureWindow,
    variant,
    setBuildingQuery,
  ])

  useEffect(() => {
    if (riskConfig.id !== 'hurricane' && riskConfig.buildingsMode !== 'query')
      return
    if (!point) return

    const dataset = resolveHazardDataset(riskConfig, {
      timePeriod,
      futureWindow,
      variant,
    })
    const period = dataset.variable.replace(/^ead_/, '')

    setBuildingQuery({ status: 'loading' })

    const controller = new AbortController()

    const query = async (): Promise<BuildingQueryState> => {
      const detail = await queryChazPoint(dataset, period, point)
      if (!detail || detail.ead === null) return { status: 'error' }
      return {
        status: 'success',
        value: detail.ead * riskConfig.unitScale,
        values: { [dataset.variable]: detail.ead },
        detail,
      }
    }

    query()
      .then((state) => {
        if (controller.signal.aborted) return
        setBuildingQuery(state)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        console.error('Building query failed:', error)
        setBuildingQuery({ status: 'error' })
      })

    return () => controller.abort()
  }, [point, riskConfig, timePeriod, futureWindow, variant, setBuildingQuery])
}
