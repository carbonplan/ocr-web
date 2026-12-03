import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Flex, Spinner } from 'theme-ui'
//@ts-expect-error - carbonplan components types not available
import { Select, Table } from '@carbonplan/components'
import { useShallow } from 'zustand/react/shallow'
import { LngLatBounds } from 'maplibre-gl'

import { getGeographyRisk, getBoundingBox } from '@/lib/risk-utils'
import { useStore } from '@/lib/store'
import { GEOGRAPHY_MIN_ZOOM } from '@/lib/config'
import { GeographyKey } from '@/types/location'
import { useScore } from '@/hooks/useScore'
import Histogram, { formatBuildingCount } from './histogram'
import ValueBadge from '../value-badge'
import EyeCheckbox from '../eye-checkbox'

const GEOGRAPHY_LABELS = {
  nation: 'contiguous U.S.',
  state: 'state',
  county: 'county',
  censusTract: 'census tract',
  censusBlock: 'census block',
}

// The active hazard's distribution of risk scores across the selected region,
// with the selected building's score highlighted
const RiskHistogram = () => {
  const hasRegions = useStore((state) => !!state.riskConfig.vector.regions)
  const hazardLabel = useStore((state) => state.riskConfig.label)
  const selectedBuilding = useStore((state) => state.selectedBuilding)
  const map = useStore((state) => state.map)
  const geographyLevel = useStore((state) => state.selectedGeographyLevel)
  const setGeographyLevel = useStore((state) => state.setSelectedGeographyLevel)
  const showOnMap = useStore((state) => state.showGeographyHighlight)
  const setShowOnMap = useStore((state) => state.setShowGeographyHighlight)
  const activeGeographies = useStore(
    useShallow((state) => state.activeGeographies),
  )
  const geographiesLoading = useStore((state) => state.geographiesLoading)
  const [zoom, setZoom] = useState(0)
  const activeGeography = activeGeographies[geographyLevel]

  // with no region yet, the hook would describe the selection instead
  const regionScore = useScore(activeGeography ?? null)
  const { score, color } = activeGeography
    ? regionScore
    : { score: null, color: undefined }
  const { score: buildingScore } = useScore(selectedBuilding)
  const data = useStore(
    useShallow(
      (state) =>
        getGeographyRisk(
          state.activeGeographies[geographyLevel],
          state.riskConfig,
          state,
        ) ?? [],
    ),
  )

  const previousBoundsRef = useRef<LngLatBounds | null>(null)
  const previousBuildingIDRef = useRef<number | null>(null)

  function getRegionName(args: { mode: 'short' }): string | null
  function getRegionName(args?: { mode: 'long' }): string
  function getRegionName({ mode } = { mode: 'long' }) {
    const fallback =
      mode === 'short' ? null : `the ${GEOGRAPHY_LABELS[geographyLevel]}`
    if (geographyLevel === 'nation') {
      return fallback
    }

    const name = activeGeography?.name
    if (['county', 'state'].includes(geographyLevel)) {
      if (!name) {
        return fallback
      } else if (geographyLevel === 'county') {
        return `${name} County`
      } else {
        return name
      }
    }

    const geoid = activeGeography?.geoid
    if (!geoid) {
      return fallback
    }
    // Extract 4-digit identifiers based on https://www.census.gov/programs-surveys/geography/guidance/geo-identifiers.html
    if (geographyLevel === 'censusTract') {
      return mode === 'short'
        ? geoid.slice(5, 9)
        : `Census Tract ${geoid.slice(5, 9)}`
    }
    return mode === 'short'
      ? geoid.slice(11)
      : `Census Block ${geoid.slice(11)}`
  }

  const fitBoundsToGeography = useCallback(() => {
    if (map && activeGeography) {
      const bbox = getBoundingBox(activeGeography)
      if (bbox) {
        map.fitBounds(bbox, {
          padding: 100,
          duration: 500,
        })
      }
    }
  }, [map, activeGeography])

  const handleShowRegionChange = () => {
    const newValue = !showOnMap
    setShowOnMap(newValue)
    if (!map) return
    if (newValue) {
      if (!previousBoundsRef.current && selectedBuilding) {
        previousBoundsRef.current = map.getBounds()
      }
      fitBoundsToGeography()
    } else if (previousBoundsRef.current && selectedBuilding) {
      map.fitBounds(previousBoundsRef.current, {
        duration: 500,
      })
      previousBoundsRef.current = null
    }
  }

  useEffect(() => {
    if (showOnMap) {
      fitBoundsToGeography()
    }
    // exclude fitBoundsToGeography from deps to avoid loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOnMap, geographyLevel])

  useEffect(() => {
    if (!map) return

    if (
      selectedBuilding &&
      selectedBuilding.id !== previousBuildingIDRef.current
    ) {
      const handleMoveEnd = () => {
        previousBoundsRef.current = map.getBounds()
      }
      map.once('moveend', handleMoveEnd)
      previousBuildingIDRef.current = selectedBuilding.id ?? null
    }
  }, [selectedBuilding, map, showOnMap])

  useEffect(() => {
    if (!map) return
    const updateZoom = () => {
      setZoom(map.getZoom())
    }
    updateZoom()
    map.on('moveend', updateZoom)
    return () => {
      map.off('moveend', updateZoom)
    }
  }, [map])

  const isGeographyUnavailable = zoom < GEOGRAPHY_MIN_ZOOM[geographyLevel]

  const header = (
    <Flex
      sx={{
        alignItems: 'baseline',
        gap: 3,
        flexDirection: ['column', 'row', 'row', 'row'],
        // the table styles its first column as a secondary label
        color: 'primary',
      }}
    >
      <Select
        key='geography'
        aria-label='Select geographic level'
        size='xs'
        value={geographyLevel}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
          setGeographyLevel(e.target.value as GeographyKey)
        }}
        sx={{
          '& select': {
            fontSize: [1, 1, 1, 2],
            fontFamily: 'mono',
            letterSpacing: 'mono',
            textTransform: 'uppercase',
          },
          '& svg': {
            fill: 'primary',
          },
        }}
      >
        <option value='nation'>Continental U.S.</option>
        <option value='state'>State</option>
        <option value='county'>County</option>
        <option value='censusTract'>Census tract</option>
        <option value='censusBlock'>Census block</option>
      </Select>
      <Flex
        as='label'
        sx={{
          gap: 1,
          fontFamily: 'mono',
          letterSpacing: 'mono',
          textTransform: 'uppercase',
          fontSize: [1, 1, 1, 2],
          cursor: 'pointer',
        }}
      >
        {getRegionName({ mode: 'short' }) ?? <>&#8203;</>}
        <EyeCheckbox checked={showOnMap} onChange={handleShowRegionChange} />
      </Flex>
    </Flex>
  )

  let message
  if (!hasRegions) {
    message = `Regional data not yet available for ${hazardLabel.toLowerCase()}.`
  } else if (isGeographyUnavailable) {
    message = `Zoom in to view ${GEOGRAPHY_LABELS[geographyLevel]} data.`
  } else if (geographiesLoading) {
    message = <Spinner size={24} />
  } else {
    message = 'No data available.'
  }

  return (
    <Box sx={{ mb: 6 }}>
      <Box sx={{ position: 'relative', mt: 2, mb: 7 }}>
        <Histogram
          region={getRegionName()}
          data={data}
          score={buildingScore}
          sx={data.length > 0 ? undefined : { opacity: 0.1 }}
        />
        {!data.length && (
          <Box
            sx={{
              position: 'absolute',
              top: '35%',
              width: '100%',
              textAlign: 'center',
              px: 7,
              color: 'secondary',
            }}
          >
            {message}
          </Box>
        )}
      </Box>

      <Table
        header={header}
        columns={[4, 3, 3, 3]}
        start={[1, [3, 2, 2, 2]]}
        width={[1, [3, 2, 2, 2]]}
        data={[
          [
            'Structures',
            <ValueBadge
              key='count'
              value={
                activeGeography &&
                formatBuildingCount(activeGeography.buildingCount)
              }
              unit='#'
              whitespace={false}
              sx={{ minWidth: '34px' }}
            />,
          ],
          [
            'Median score',
            <ValueBadge
              key='median'
              value={score}
              unit='#'
              color={score ? color : undefined}
              whitespace={false}
              sx={{ minWidth: '34px' }}
            />,
          ],
        ]}
        borderTop={false}
        index={false}
        sx={{
          '& tr': {
            py: 2,
            alignItems: 'baseline',
          },
          '& tr td:first-of-type': {
            fontFamily: 'mono',
            letterSpacing: 'mono',
            textTransform: 'uppercase',
            color: 'secondary',
            fontSize: [1, 1, 1, 2],
            whiteSpace: 'nowrap',
          },
        }}
      />
    </Box>
  )
}

export default RiskHistogram
