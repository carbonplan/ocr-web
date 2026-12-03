import { Box } from 'theme-ui'
//@ts-expect-error - carbonplan components types not available
import { Link, Table } from '@carbonplan/components'
import { useDownloadGeographies } from '@/hooks/useGeography'
import { useStore } from '@/lib/store'
import { DownloadLevel } from '@/lib/region-lookup'
import { getGeographyName, getRegionName } from '@/lib/risk-utils'
import Section from '../section'
import { Download } from './download'

const BUILDING_LEVELS: [DownloadLevel, string][] = [
  ['county', 'County'],
  ['censusTract', 'Census tract'],
  ['censusBlock', 'Census block'],
]

const tableSx = {
  '& tr': {
    py: 2,
    alignItems: 'baseline',
  },
  '& tr td:first-of-type': {
    fontFamily: 'mono',
    letterSpacing: 'mono',
    textTransform: 'uppercase',
    color: 'secondary',
    fontSize: [1, 1, 1, 2],
    whiteSpace: 'nowrap',
  },
}

const DataDownloads = () => {
  const { geographies, loading } = useDownloadGeographies()
  const hasSelection = useStore((state) => !!state.selectionTarget)
  const hasRegions = useStore((state) => !!state.riskConfig.vector.regions)

  const status = (level: DownloadLevel) => {
    if (!hasSelection) return 'No location selected'
    if (!hasRegions) return 'Not yet available'
    if (loading) return 'Loading…'
    return getRegionName(level, geographies[level], 'short') ?? 'Not found'
  }

  return (
    <Section label='Data downloads'>
      <Box>
        Downloads of the full dataset, as well regional summary statistics are
        available in the{' '}
        <Link href='https://docs.carbonplan.org/ocr/en/latest/access-data.html'>
          documentation
        </Link>
        .
      </Box>

      <Box sx={{ mt: 3 }}>
        For on-demand generation of building-level risk data for all buildings
        in the selected county, census tract, or census block, use the downloads
        below.
      </Box>

      <Table
        columns={[4, 3, 3, 3]}
        start={[1, [3, 2, 2, 2]]}
        width={[1, [3, 2, 2, 2]]}
        data={BUILDING_LEVELS.map(([level, label]) => [
          label,
          <Box key={level}>
            <Box sx={{ color: 'secondary', fontSize: [1, 1, 1, 2], mb: 1 }}>
              {status(level)}
            </Box>
            <Download
              level={level}
              geography={geographies[level]}
              countyName={getGeographyName(geographies.county)}
            />
          </Box>,
        ])}
        index={false}
        sx={{ ...tableSx, mt: 3 }}
      />

      <Box sx={{ mt: 3 }}>
        See the{' '}
        <Link href='https://docs.carbonplan.org/ocr/en/latest/access-data.html#schema_2'>
          documentation
        </Link>{' '}
        for more information about these files, including data schema.
      </Box>
    </Section>
  )
}

export default DataDownloads
