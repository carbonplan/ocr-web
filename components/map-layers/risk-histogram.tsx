import { Box } from 'theme-ui'
import Histogram from '../regional-info/histogram'
import { useStore } from '@/lib/store'
import { useShallow } from 'zustand/shallow'
import { getGeographyRisk } from '@/lib/risk-utils'
import { useScore } from '@/hooks/useScore'

// The active hazard's national distribution of risk scores, with the selected
// building's score highlighted
const RiskHistogram = () => {
  const data = useStore(
    useShallow(
      (state) =>
        getGeographyRisk(
          state.activeGeographies.nation,
          state.riskConfig,
          state,
        ) ?? [],
    ),
  )
  const selectedBuilding = useStore((state) => state.selectedBuilding)
  const { score: buildingScore } = useScore(selectedBuilding)

  return (
    <Box sx={{ mb: 6 }}>
      <Histogram
        region={'contiguous U.S.'}
        data={data}
        score={buildingScore}
        sx={data.length > 0 ? undefined : { opacity: 0.1 }}
      />
    </Box>
  )
}

export default RiskHistogram
