import LayerList from '../layer-list'
import { useStore } from '@/lib/store'
import { useScore } from '@/hooks/useScore'
import { RISK_LAYER_ID } from '@/lib/hazards'
import { useFdpPoint } from '@/hooks/useFdpPoint'
import { FDP_DRIVERS } from '@/lib/hazards/flood'
import FloodRisk from './flood-risk'
import DamageProbability from './damage-probability'
import Drivers from './drivers'
import StandardError, { useStandardErrorColor } from './standard-error'
import { HISTORIC_FLOODS_LAYER_ID } from '@/lib/historic-events'
import HistoricFloods, { useHistoricFloods } from './historic-floods'

const FloodLayers = () => {
  const mapLayer = useStore((state) => state.mapLayer)
  const setMapLayer = useStore((state) => state.setMapLayer)
  const selectedBuilding = useStore((state) => state.selectedBuilding)

  const unitScale = useStore((state) => state.riskConfig.unitScale)
  // the selected building's fdp, from the buildings file, whichever layer shows
  const { score, value, color: scoreColor } = useScore(selectedBuilding)
  const color = score && score !== '0' ? scoreColor : undefined
  // every variable at the selection, read once for the sections below
  const point = useFdpPoint()
  const se =
    point.status === 'success' && point.data.fdpSe !== null
      ? point.data.fdpSe * unitScale
      : null
  const seColor = useStandardErrorColor(se)
  const { events } = useHistoricFloods()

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
          children: <FloodRisk />,
        },
        {
          id: 'fdp',
          group: 'Risk',
          label: 'Flood damage probability',
          checked: mapLayer === 'fdp',
          setChecked: () => setMapLayer('fdp'),
          value,
          color,
          toFixed: 1,
          children: <DamageProbability />,
        },
        {
          id: 'fdp_se',
          group: 'Model diagnostics',
          label: 'Standard error',
          checked: mapLayer === 'fdp_se',
          setChecked: () => setMapLayer('fdp_se'),
          value: se,
          color: seColor,
          toFixed: 1,
          children: <StandardError point={point} />,
        },
        {
          id: 'contribution',
          group: 'Model diagnostics',
          label: 'Drivers of risk',
          checked: mapLayer === 'contribution',
          setChecked: () => setMapLayer('contribution'),
          value: FDP_DRIVERS.length,
          unit: '#',
          toFixed: 0,
          children: <Drivers point={point} />,
        },
        {
          id: HISTORIC_FLOODS_LAYER_ID,
          group: 'History',
          label: 'Previous floods',
          checked: mapLayer === HISTORIC_FLOODS_LAYER_ID,
          setChecked: () => setMapLayer(HISTORIC_FLOODS_LAYER_ID),
          value: events ? events.length : null,
          toFixed: 0,
          unit: '#',
          children: <HistoricFloods />,
        },
      ]}
    />
  )
}

export default FloodLayers
