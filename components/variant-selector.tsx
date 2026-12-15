import { Box } from 'theme-ui'
import {
  Filter,
  Row,
  Column,
  //@ts-expect-error - carbonplan components types not available
} from '@carbonplan/components'

import { useStore } from '@/lib/store'
import { resolveVariant } from '@/lib/hazards'
import TooltipWrapper from './tooltip'

// Variants are versions of the projections, so the choice only shows for the
// future climate.
const VariantSelector = () => {
  const variants = useStore((state) => state.riskConfig.variants)
  const variant = useStore((state) =>
    resolveVariant(state.riskConfig, state.variant),
  )
  const setVariant = useStore((state) => state.setVariant)
  const timePeriod = useStore((state) => state.timePeriod)
  const hazardId = useStore((state) => state.riskConfig.id)

  if (!variants || timePeriod !== 'future') return null

  const filter = (
    <Filter
      key={hazardId}
      role='group'
      aria-label={`Select ${variants.label.toLowerCase()}`}
      values={Object.fromEntries(
        variants.options.map(({ id }) => [id, id === variant]),
      )}
      labels={Object.fromEntries(
        variants.options.map(({ id, label }) => [id, label]),
      )}
      setValues={(values: Record<string, boolean>) => {
        const selected = Object.keys(values).find((key) => values[key])
        if (selected) setVariant(selected)
      }}
    />
  )

  return (
    <Row columns={[6, 8, 4, 4]}>
      <Column start={[1]} width={1}>
        <Box variant='label'>{variants.label}</Box>
      </Column>
      <Column start={[3, 2, 2, 2]} width={[4, 7, 3, 3]} sx={{ mb: '-5px' }}>
        {variants.tooltip ? (
          <TooltipWrapper
            tooltip={variants.tooltip}
            sx={{ justifyContent: 'flex-start', gap: 3 }}
          >
            {filter}
          </TooltipWrapper>
        ) : (
          filter
        )}
      </Column>
    </Row>
  )
}

export default VariantSelector
