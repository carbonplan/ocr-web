import LayerList from '../layer-list'
import { useStore } from '@/lib/store'
import { useScore } from '@/hooks/useScore'
import { usePeakWind, WIND_SPEED_LAYER_ID } from '@/hooks/usePeakWind'
import { RISK_LAYER_ID, toDisplayUnits } from '@/lib/hazards'
import AnnualLoss from './annual-loss'
import HurricaneRisk from './hurricane-risk'
import PeakWinds from './peak-winds'
import HistoricStorms, { useHistoricStorms } from './historic-storms'
import { HISTORIC_STORMS_LAYER_ID } from '@/lib/historic-events'

const ANNUAL_LOSS_LAYER_ID = 'annual_loss'

const HurricaneLayers = () => {
  const mapLayer = useStore((state) => state.mapLayer)
  const setMapLayer = useStore((state) => state.setMapLayer)
  const selectedBuilding = useStore((state) => state.selectedBuilding)
  const buildingQuery = useStore((state) => state.buildingQuery)
  const riskConfig = useStore((state) => state.riskConfig)

  const { score, color: scoreColor } = useScore(selectedBuilding)
  const color = score && score !== '0' ? scoreColor : undefined
  // peak winds are binned by Saffir-Simpson category rather than by risk score,
  // so that row carries its own color off the wind speed layer's scale
  const { value: peakWind, color: peakWindColor } = usePeakWind()
  const { storms } = useHistoricStorms()

  const detail =
    buildingQuery.status === 'success' ? buildingQuery.detail : undefined
  const annualLoss = toDisplayUnits(
    riskConfig,
    ANNUAL_LOSS_LAYER_ID,
    detail?.ead,
  )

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
          children: <HurricaneRisk />,
        },
        {
          id: ANNUAL_LOSS_LAYER_ID,
          group: 'Risk',
          label: 'Annual loss',
          checked: mapLayer === ANNUAL_LOSS_LAYER_ID,
          color,
          setChecked: () => setMapLayer(ANNUAL_LOSS_LAYER_ID),
          value: annualLoss,
          children: <AnnualLoss />,
        },
        {
          id: WIND_SPEED_LAYER_ID,
          group: 'Hazard intensity',
          label: 'Peak winds',
          checked: mapLayer === WIND_SPEED_LAYER_ID,
          setChecked: () => setMapLayer(WIND_SPEED_LAYER_ID),
          value: peakWind,
          color: peakWindColor,
          toFixed: 0,
          unit: '#',
          children: <PeakWinds />,
        },
        {
          id: HISTORIC_STORMS_LAYER_ID,
          group: 'History',
          label: 'Previous storms',
          checked: mapLayer === HISTORIC_STORMS_LAYER_ID,
          setChecked: () => setMapLayer(HISTORIC_STORMS_LAYER_ID),
          value: storms ? storms.length : null,
          toFixed: 0,
          unit: '#',
          children: <HistoricStorms />,
        },
      ]}
    />
  )
}

export default HurricaneLayers
