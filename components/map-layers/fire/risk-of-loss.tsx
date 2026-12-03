import { Box } from 'theme-ui'
import { useStore } from '@/lib/store'
import {
  getAdjustedBurnProbability,
  getConditionalRiskUsfs,
  getRiskScore,
  getSelectionProperties,
} from '@/lib/risk-utils'
import TooltipTable from '../../tooltip-table'

const RiskOfLoss = () => {
  const risk = useStore((state) =>
    getRiskScore(getSelectionProperties(state), state.riskConfig, state),
  )
  const bp = useStore((state) =>
    getAdjustedBurnProbability(getSelectionProperties(state), state.timePeriod),
  )
  const conditionalRisk = useStore((state) =>
    getConditionalRiskUsfs(getSelectionProperties(state)),
  )

  const calculationValues = [
    {
      key: 'rps',
      operator: '=',
      label: (
        <>
          Risk{' '}
          <Box
            as='br'
            aria-hidden='true'
            sx={{ display: ['block', 'block', 'block', 'none'] }}
          />{' '}
          of loss
        </>
      ),
      value: risk,
    },
    {
      key: 'bp',
      operator: 'x',
      unit: '#',
      toFixed: 3,
      label: (
        <>
          Burn{' '}
          <Box
            as='br'
            aria-hidden='true'
            sx={{ display: ['block', 'block', 'block', 'none'] }}
          />{' '}
          probability
        </>
      ),
      value: bp,
    },
    {
      key: 'crps',
      toFixed: 1,
      label: (
        <>
          Conditional{' '}
          <Box
            as='br'
            aria-hidden='true'
            sx={{ display: ['block', 'block', 'block', 'none'] }}
          />{' '}
          risk
        </>
      ),
      value: conditionalRisk,
    },
  ]

  return (
    <>
      <Box>
        An annual value that represents the expected relative risk of loss in a
        given year, accounting for both the frequency and magnitude of a loss
        event.
      </Box>

      <Box sx={{ mt: 3 }}>
        This value is calculated at every pixel with the following equation:
      </Box>

      <Box sx={{ variant: 'srOnly' }}>
        Risk of loss (%) equals burn probability (#) times conditional risk (%).
      </Box>

      <TooltipTable
        values={calculationValues}
        tooltipId='risk-calculation-tooltip'
      />
    </>
  )
}

export default RiskOfLoss
