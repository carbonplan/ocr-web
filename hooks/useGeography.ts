import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { GEOGRAPHY_MIN_ZOOM } from '@/lib/config'
import {
  DownloadGeographies,
  NO_DOWNLOAD_GEOGRAPHIES,
  lookupDownloadGeographies,
  lookupGeography,
} from '@/lib/region-lookup'
import { HazardConfig } from '@/lib/hazards'
import { Geography, GeographyKey, GeographyTarget } from '@/types/location'

const NATION_TARGET: GeographyTarget = { kind: 'point', lng: 0, lat: 0 }

/** Whether the map is zoomed in to at least `minZoom`, as of its last move. */
const useZoomedIn = (minZoom: number) => {
  const map = useStore((state) => state.map)
  const [zoomedIn, setZoomedIn] = useState(minZoom <= 0)

  useEffect(() => {
    if (!map) return
    const update = () => setZoomedIn(map.getZoom() >= minZoom)
    update()
    map.on('moveend', update)
    return () => {
      map.off('moveend', update)
    }
  }, [map, minZoom])

  return zoomedIn
}

type Result<T> = {
  // what `value` was looked up for; a value for another level or hazard is
  // not shown while its replacement loads
  key: string
  value: T
  loading: boolean
}

/** The region of `level` at the store's geography target: the selection, or
 * else the map center. Levels too fine for the current zoom are not looked up. */
export const useGeography = (level: GeographyKey) => {
  const hazard = useStore((state) => state.riskConfig)
  // the nation is the same wherever the map is
  const target = useStore((state) =>
    level === 'nation' ? NATION_TARGET : state.geographyTarget,
  )
  const zoomedIn = useZoomedIn(GEOGRAPHY_MIN_ZOOM[level])
  const key = `${hazard.id}:${level}`
  const [result, setResult] = useState<Result<Geography | null>>({
    key,
    value: null,
    loading: false,
  })

  useEffect(() => {
    if (target === 'pending') {
      setResult({ key, value: null, loading: true })
      return
    }
    if (!target || !zoomedIn) {
      setResult({ key, value: null, loading: false })
      return
    }
    let current = true
    // a new point keeps the last region shown until its own arrives
    setResult((prev) => ({
      key,
      value: prev.key === key ? prev.value : null,
      loading: true,
    }))
    lookupGeography(hazard, level, target)
      .then((value) => current && setResult({ key, value, loading: false }))
      .catch((error) => {
        console.error('Region lookup failed:', error)
        // show no region rather than the last location's
        if (current) setResult({ key, value: null, loading: false })
      })
    return () => {
      current = false
    }
  }, [hazard, level, key, target, zoomedIn])

  const fresh = result.key === key
  return {
    geography: fresh ? result.value : null,
    loading: fresh ? result.loading : true,
    zoomedIn,
  }
}

/** The selection's county, tract and block, at any zoom. */
export const useDownloadGeographies = () => {
  const hazard: HazardConfig = useStore((state) => state.riskConfig)
  const target = useStore((state) => state.selectionTarget)
  const [result, setResult] = useState<Result<DownloadGeographies>>({
    key: hazard.id,
    value: NO_DOWNLOAD_GEOGRAPHIES,
    loading: false,
  })

  useEffect(() => {
    const key = hazard.id
    if (!target || target === 'pending') {
      setResult({
        key,
        value: NO_DOWNLOAD_GEOGRAPHIES,
        loading: target === 'pending',
      })
      return
    }
    let current = true
    setResult({ key, value: NO_DOWNLOAD_GEOGRAPHIES, loading: true })
    lookupDownloadGeographies(hazard, target)
      .then((value) => current && setResult({ key, value, loading: false }))
      .catch((error) => {
        console.error('Region lookup failed:', error)
        if (current)
          setResult({ key, value: NO_DOWNLOAD_GEOGRAPHIES, loading: false })
      })
    return () => {
      current = false
    }
  }, [hazard, target])

  return {
    geographies:
      result.key === hazard.id ? result.value : NO_DOWNLOAD_GEOGRAPHIES,
    loading: result.loading,
  }
}
