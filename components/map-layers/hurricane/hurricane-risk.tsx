import { Box } from 'theme-ui'
import RiskHistogram from '../risk-histogram'

const HurricaneRisk = () => (
  <>
    <Box>
      The risk score is a categorical classification of expected annual loss:
      the average share of a building’s value expected to be lost each year to
      tropical cyclone damage.
    </Box>
    <Box sx={{ mt: 3 }}>
      Values describe ~9 km grid cells, so nearby buildings share them.
    </Box>
    <RiskHistogram />
  </>
)

export default HurricaneRisk
