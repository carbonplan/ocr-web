import { Box, useThemeUI } from 'theme-ui'
import { alpha } from '@theme-ui/color'
import { useStore } from '@/lib/store'
import { getMapLayer, toDisplayUnits } from '@/lib/hazards'
import { getContinuousColor, useColormap } from '@/lib/colormaps'
import { FdpPointQuery } from '@/hooks/useFdpPoint'
import ScoreBar from '../../score-bar'
import ValueBadge from '../../value-badge'

const MAX = 100
const MIN_BRACKET = '6px'

const toPosition = (bins: number[], value: number, hideZeroScore: boolean) => {
  const k = Math.max(
    0,
    bins.findLastIndex((lo) => value >= lo),
  )
  const lo = bins[k]
  const hi = bins[k + 1] ?? MAX
  const within = Math.min(1, Math.max(0, (value - lo) / (hi - lo)))
  return hideZeroScore
    ? ((k + within) / bins.length) * 100
    : ((1 + k + within) / (bins.length + 1)) * 100
}

// TODO: ensure this color is Badge-friendly
export const useStandardErrorColor = (se: number | null) => {
  const riskConfig = useStore((state) => state.riskConfig)
  const seLayer = getMapLayer(riskConfig, 'fdp_se')
  const colormap = useColormap({ name: seLayer?.colormap, continuous: true })
  const bins = seLayer?.binBoundaries
  if (se === null || !bins) return undefined
  return getContinuousColor(colormap, [bins[0], bins[bins.length - 1]], se)
}

const StandardError = ({ point }: { point: FdpPointQuery }) => {
  const riskConfig = useStore((state) => state.riskConfig)
  const { theme } = useThemeUI()
  // each layer's own scale, whichever layer the map shows
  const fdpLayer = getMapLayer(riskConfig, 'fdp')
  const fdpBins = fdpLayer?.binBoundaries ?? riskConfig.binBoundaries
  const fdpColormap = useColormap({
    name: fdpLayer?.colormap ?? riskConfig.colormap,
    count: fdpBins.length,
  })
  const data = point.status === 'success' ? point.data : null
  const p = toDisplayUnits(riskConfig, 'fdp', data?.fdp)
  const se = toDisplayUnits(riskConfig, 'fdp_se', data?.fdpSe)
  const seColor = useStandardErrorColor(se)

  const hideZeroScore = Boolean(riskConfig.hideZeroScore)
  let range
  if (p !== null && se !== null) {
    range = {
      center: toPosition(fdpBins, p, hideZeroScore),
      lower: toPosition(fdpBins, Math.max(0, p - se), hideZeroScore),
      upper: toPosition(fdpBins, Math.min(MAX, p + se), hideZeroScore),
    }
  }

  return (
    <>
      <Box>
        How much the probability here typically moves when the model is refit on
        a resample of the same flood reports. This understates the real
        uncertainty: it leaves out new reports, the choice of no-damage points,
        and errors in the model itself.
      </Box>
      <Box sx={{ mt: 3 }}>
        Each of the 18 major U.S. watersheds has its own model, so the standard
        error can change abruptly at watershed boundaries, where neighboring
        places are scored by different models.
      </Box>
      <Box sx={{ mt: 3 }}>
        The flood damage probability at this location is{' '}
        <ValueBadge value={p} toFixed={1} />
        , give or take <ValueBadge value={se} toFixed={1} color={seColor} />.
        <ScoreBar
          labels
          bins={fdpBins}
          colormap={fdpColormap}
          value={p}
          sx={{ mt: 3, opacity: range ? 1 : 0.3 }}
        >
          {range && (
            <>
              <Box
                sx={{
                  position: 'absolute',
                  top: '-3px',
                  bottom: '-8px',
                  left: `${(range.lower + range.upper) / 2}%`,
                  width: `max(${range.upper - range.lower}%, ${MIN_BRACKET})`,
                  transform: 'translateX(-50%)',
                  bg: alpha('primary', 0.3)(theme),
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  top: '-3px',
                  bottom: '-12px',
                  left: `${range.center}%`,
                  width: '2px',
                  transform: 'translateX(-50%)',
                  bg: 'primary',
                }}
              />
            </>
          )}
        </ScoreBar>
      </Box>
    </>
  )
}

export default StandardError
