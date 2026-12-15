import LayerList from '../layer-list'
import { useStore } from '@/lib/store'
import {
  getAdjustedBurnProbability,
  getConditionalRiskUsfs,
  getSelectionProperties,
} from '@/lib/risk-utils'
import { useScore } from '@/hooks/useScore'
import { useLayerColor } from '@/hooks/useLayerColor'
import { RISK_LAYER_ID } from '@/lib/hazards'
import FireRisk from './fire-risk'
import RiskOfLoss from './risk-of-loss'
import BurnProbability from './burn-probability'
import ConditionalRisk from './conditional-risk'
import HistoricFires, { useHistoricFires } from './historic-fires'
import { HISTORIC_FIRES_LAYER_ID } from '@/lib/historic-events'

const FireLayers = () => {
  const mapLayer = useStore((state) => state.mapLayer)
  const setMapLayer = useStore((state) => state.setMapLayer)
  const selectedBuilding = useStore((state) => state.selectedBuilding)

  const { score, value, color: scoreColor } = useScore(selectedBuilding)
  const color = score && score !== '0' ? scoreColor : undefined

  const bp = useStore((state) =>
    getAdjustedBurnProbability(getSelectionProperties(state), state.timePeriod),
  )
  const conditionalRisk = useStore((state) =>
    getConditionalRiskUsfs(getSelectionProperties(state)),
  )
  const bpColor = useLayerColor('bp', bp)
  const conditionalRiskColor = useLayerColor('crps', conditionalRisk)
  const { fires } = useHistoricFires()

  return (
    <LayerList
      items={[
        {
          id: RISK_LAYER_ID,
          group: 'Risk',
          label: 'Risk score',
          value: score,
          color,
          checked: mapLayer === RISK_LAYER_ID,
          setChecked: () => setMapLayer(RISK_LAYER_ID),
          unit: '#',
          children: <FireRisk />,
        },
        {
          id: 'rps',
          group: 'Risk',
          label: 'Risk of loss',
          checked: mapLayer === 'rps',
          setChecked: () => setMapLayer('rps'),
          value,
          color,
          children: <RiskOfLoss />,
        },
        {
          id: 'bp',
          group: 'Model components',
          label: 'Burn probability',
          checked: mapLayer === 'bp',
          unit: '#',
          toFixed: 4,
          leadingZero: false,
          setChecked: () => setMapLayer('bp'),
          value: bp,
          color: bpColor,
          children: <BurnProbability />,
        },
        {
          id: 'crps',
          group: 'Model components',
          label: 'Conditional risk',
          checked: mapLayer === 'crps',
          setChecked: () => setMapLayer('crps'),
          value: conditionalRisk,
          color: conditionalRiskColor,
          toFixed: 1,
          children: <ConditionalRisk />,
        },
        {
          id: HISTORIC_FIRES_LAYER_ID,
          group: 'History',
          label: 'Previous fires',
          checked: mapLayer === HISTORIC_FIRES_LAYER_ID,
          setChecked: () => setMapLayer(HISTORIC_FIRES_LAYER_ID),
          value: fires ? fires.length : null,
          toFixed: 0,
          unit: '#',
          children: <HistoricFires />,
        },
      ]}
    />
  )
}

export default FireLayers
