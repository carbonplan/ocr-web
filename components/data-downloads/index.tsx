import { Box, Flex } from 'theme-ui'
//@ts-expect-error - carbonplan components types not available
import { Link, Table } from '@carbonplan/components'
import { useDownloadGeographies } from '@/hooks/useGeography'
import { useStore } from '@/lib/store'
import { DownloadLevel } from '@/lib/region-lookup'
import { getGeographyName, getRegionName } from '@/lib/risk-utils'
import Section from '../section'
import { Download } from './download'

// each row's label until its region is found
const BUILDING_LEVELS: [DownloadLevel, string][] = [
  ['county', 'County'],
  ['censusTract', 'Census tract'],
  ['censusBlock', 'Census block'],
]

const DataDownloads = () => {
  const { geographies, loading } = useDownloadGeographies()
  const hasSelection = useStore((state) => !!state.selectionTarget)
  const hasRegions = useStore((state) => !!state.riskConfig.vector.regions)

  const hints = {
    unavailable: `select a different hazard.`,
    unselected: 'select a location on the map.',
    selected: 'use the downloads below.',
  }
  let hint: keyof typeof hints
  if (!hasRegions) hint = 'unavailable'
  else if (!hasSelection) hint = 'unselected'
  else hint = 'selected'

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

      <Box sx={{ mt: 3 }}></Box>

      {/* every hint is laid out in one cell, so the table below keeps its
          place as the shown hint changes */}
      <Box
        sx={{
          mt: 3,
          mb: 2,
          display: 'grid',
          color: 'primary',
        }}
      >
        {Object.entries(hints).map(([key, text]) => (
          <Box
            key={key}
            aria-hidden={key !== hint}
            sx={{
              gridArea: '1 / 1',
              visibility: key === hint ? 'visible' : 'hidden',
            }}
          >
            For on-demand generation of building-level risk data for all
            buildings in the selected county, census tract, or census block,{' '}
            {text}
          </Box>
        ))}
      </Box>

      <Table
        columns={[4, 3, 3, 3]}
        start={[1]}
        width={[[4, 3, 3, 3]]}
        data={BUILDING_LEVELS.map(([level, label]) => [
          <Flex
            key={level}
            sx={{
              justifyContent: 'space-between',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              columnGap: 3,
              rowGap: 1,
            }}
          >
            <Box
              sx={{
                color: 'secondary',
                fontFamily: 'mono',
                letterSpacing: 'mono',
                textTransform: 'uppercase',
                fontSize: [1, 1, 1, 2],
              }}
            >
              {(!loading && getRegionName(level, geographies[level])) || label}
            </Box>
            <Download
              level={level}
              geography={geographies[level]}
              countyName={getGeographyName(geographies.county)}
            />
          </Flex>,
        ])}
        index={false}
        sx={{ '& tr': { py: 2 } }}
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
