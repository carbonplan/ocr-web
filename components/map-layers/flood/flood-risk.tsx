import { Box } from 'theme-ui'
import RiskHistogram from '../risk-histogram'

const FloodRisk = () => (
  <>
    <Box>
      The risk scoring system is a categorical classification of continuous
      values of flood damage probability.
    </Box>
    <RiskHistogram />
  </>
)

export default FloodRisk
