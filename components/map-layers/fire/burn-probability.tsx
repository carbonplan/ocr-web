import { Box, Flex } from 'theme-ui'
import { useMemo } from 'react'
import { useStore } from '@/lib/store'
import {
  getAdjustedBurnProbability,
  getSelectionProperties,
} from '@/lib/risk-utils'
import TooltipTable from '../../tooltip-table'

const PERIODS = {
  current: 'present-day climate (circa 2011)',
  future: 'future climate (circa 2047)',
}

const HORIZON_TOOLTIPS = {
  1: 'Probability of burning in a single year (equal to above).',
  15: 'Probability of burning at least once over a 15-year time horizon.',
  30: 'Probability of burning at least once over a 30-year time horizon.',
}

const getProbabilityOverHorizon = (horizon: number, bp: number | null) =>
  typeof bp === 'number' ? 1 - Math.pow(1 - bp, horizon) : null

const BurnProbability = () => {
  const timePeriod = useStore((state) => state.timePeriod)
  const bp = useStore((state) =>
    getAdjustedBurnProbability(getSelectionProperties(state), state.timePeriod),
  )

  const horizonValues = useMemo(
    () =>
      ([1, 15, 30] as const).map((horizon) => ({
        key: String(horizon),
        aria: `More information about ${horizon}-year time horizon`,
        label: `${horizon} ${horizon > 1 ? 'years' : 'year'}`,
        unit: '#',
        toFixed: 4,
        value: getProbabilityOverHorizon(horizon, bp),
      })),
    [bp],
  )

  return (
    <Flex sx={{ flexDirection: 'column', gap: 3 }}>
      <Box>
        The annual probability that a given location burns, shown here for{' '}
        {PERIODS[timePeriod]}. Determined by modeled wildfire frequency, and
        adjusted by fire-weather wind directions. Values range from 0 to 1.
      </Box>
      <Box>
        Over longer time horizons, the annual burn probability compounds:
        <TooltipTable
          tooltipId='time-horizon-tooltip'
          tooltips={HORIZON_TOOLTIPS}
          values={horizonValues}
        />
      </Box>
    </Flex>
  )
}

export default BurnProbability
