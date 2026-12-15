import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Flex, Spinner } from 'theme-ui'
//@ts-expect-error - carbonplan components types not available
import { Column, Row, Select, Table } from '@carbonplan/components'
import { useShallow } from 'zustand/react/shallow'
import { LngLatBounds } from 'maplibre-gl'

import {
  getGeographyRisk,
  getBoundingBox,
  getRegionName,
} from '@/lib/risk-utils'
import { useStore } from '@/lib/store'
import { GeographyKey } from '@/types/location'
import { useScore } from '@/hooks/useScore'
import { useGeography } from '@/hooks/useGeography'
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

const COLUMNS = [4, 3, 3, 3]
const START = [1, [3, 2, 2, 2]]
const WIDTH = [1, [3, 2, 2, 2]]

// The active hazard's distribution of risk scores across the selected region,
// with the selected building's score highlighted
const RiskHistogram = () => {
  const hasRegions = useStore((state) => !!state.riskConfig.vector.regions)
  const hazardLabel = useStore((state) => state.riskConfig.label)
  const selectedBuilding = useStore((state) => state.selectedBuilding)
  const map = useStore((state) => state.map)
  const setGeographyHighlight = useStore((state) => state.setGeographyHighlight)
  const [geographyLevel, setGeographyLevel] = useState<GeographyKey>('nation')
  const [showOnMap, setShowOnMap] = useState(false)
  const {
    geography: activeGeography,
    loading: geographyLoading,
    zoomedIn,
  } = useGeography(geographyLevel)

  // with no region yet, the hook would describe the selection instead
  const regionScore = useScore(activeGeography)
  const { score, color } = activeGeography
    ? regionScore
    : { score: null, color: undefined }
  const { score: buildingScore } = useScore(selectedBuilding)
  const data = useStore(
    useShallow(
      (state) =>
        getGeographyRisk(activeGeography, state.riskConfig, state) ?? [],
    ),
  )

  const highlightGeoid = showOnMap ? activeGeography?.geoid : undefined
  useEffect(() => {
    setGeographyHighlight(
      highlightGeoid ? { level: geographyLevel, geoid: highlightGeoid } : null,
    )
  }, [geographyLevel, highlightGeoid, setGeographyHighlight])
  // the outline belongs to this panel; another hazard's starts without one
  useEffect(() => () => setGeographyHighlight(null), [setGeographyHighlight])

  const previousBoundsRef = useRef<LngLatBounds | null>(null)
  const previousBuildingIDRef = useRef<number | null>(null)

  const regionName =
    getRegionName(geographyLevel, activeGeography) ??
    `the ${GEOGRAPHY_LABELS[geographyLevel]}`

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

  const header = (
    <Row columns={COLUMNS} sx={{ alignItems: 'baseline', color: 'primary' }}>
      <Column start={START[0]} width={WIDTH[0]}>
        <Select
          key='geography'
          aria-label='Select geographic level'
          size='xs'
          value={geographyLevel}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
            setGeographyLevel(e.target.value as GeographyKey)
          }}
          sxSelect={{
            bg: 'transparent',
            '& option': { bg: 'background', color: 'primary' },
          }}
          sx={{
            // one step below the xs size, so the arrow and the room left
            // for it shrink with the text (xs: 14px arrow, 26px padding)
            '& select': {
              fontSize: [1, 1, 1, 2],
              pr: [24, 24, 24, 26],
            },
            '& svg': {
              fill: 'primary',
              width: [12, 12, 12, 14],
              height: [12, 12, 12, 14],
              ml: ['-12px', '-12px', '-12px', '-14px'],
            },
          }}
        >
          <option value='nation'>Continental U.S.</option>
          <option value='state'>State</option>
          <option value='county'>County</option>
          <option value='censusTract'>Census tract</option>
          <option value='censusBlock'>Census block</option>
        </Select>
      </Column>
      <Column start={START[1]} width={WIDTH[1]}>
        <Flex
          as='label'
          sx={{
            gap: 1,
            pl: [1, 1, 1, '5px'], // the Badge's inner padding
            fontFamily: 'mono',
            letterSpacing: 'mono',
            textTransform: 'uppercase',
            fontSize: [1, 1, 1, 2],
            cursor: 'pointer',
          }}
        >
          {getRegionName(geographyLevel, activeGeography, 'short') ?? (
            <>&#8203;</>
          )}
          <EyeCheckbox checked={showOnMap} onChange={handleShowRegionChange} />
        </Flex>
      </Column>
    </Row>
  )

  let message
  if (!hasRegions) {
    message = `Regional data not yet available for ${hazardLabel.toLowerCase()}.`
  } else if (!zoomedIn) {
    message = `Zoom in to view ${GEOGRAPHY_LABELS[geographyLevel]} data.`
  } else if (geographyLoading) {
    message = <Spinner size={24} />
  } else {
    message = 'No data available.'
  }

  return (
    <Box>
      <Box sx={{ position: 'relative', mt: 2, mb: 7 }}>
        <Histogram
          region={regionName}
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
        columns={COLUMNS}
        start={START}
        width={WIDTH}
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
              color={score && score !== '0' ? color : undefined}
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
          // the Table's entries default to its faux font
          '& tr td:first-of-type': {
            variant: 'description',
            color: 'primary',
            whiteSpace: 'nowrap',
          },
        }}
      />
    </Box>
  )
}

export default RiskHistogram
