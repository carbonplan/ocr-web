import { useStore } from '@/lib/store'
import Section from '../section'
import FireLayers from './fire'
import HurricaneLayers from './hurricane'
import FloodLayers from './flood'

const Inner = () => {
  const id = useStore((state) => state.riskConfig.id)

  switch (id) {
    case 'fire':
      return <FireLayers />
    case 'flood':
      return <FloodLayers />
    case 'hurricane':
      return <HurricaneLayers />
    default:
      break
  }
}

const MapLayers = () => {
  return (
    <Section label='Map layers' defaultExpanded>
      <Inner />
    </Section>
  )
}

export default MapLayers
