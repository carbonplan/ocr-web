import { Box, Flex } from 'theme-ui'
//@ts-expect-error - carbonplan components types not available
import { Link, Table } from '@carbonplan/components'
import { useStore } from '@/lib/store'
import { STATISTICS_PATHS } from '@/lib/config'
import { GeographyKey } from '@/types/location'
import Section from '../section'
import TooltipWrapper from '../tooltip'
import { BuildingDownloadLevel, Download, DownloadButton } from './download'

const BUILDING_LEVELS: [BuildingDownloadLevel, string][] = [
  ['county', 'County'],
  ['censusTract', 'Tract'],
  ['censusBlock', 'Block'],
]

const STATS_LEVELS: [GeographyKey, string][] = [
  ['nation', 'National'],
  ['state', 'State'],
  ['county', 'County'],
  ['censusTract', 'Tract'],
  ['censusBlock', 'Block'],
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

const DownloadTable = ({
  label,
  tooltip,
  rows,
}: {
  label: string
  tooltip: React.ReactNode
  rows: [string, React.ReactNode][]
}) => (
  <Box sx={{ mt: 3 }}>
    <TooltipWrapper tooltip={tooltip}>
      <Box
        sx={{
          fontFamily: 'mono',
          letterSpacing: 'mono',
          textTransform: 'uppercase',
          fontSize: [1, 1, 1, 2],
        }}
      >
        {label}
      </Box>
    </TooltipWrapper>
    <Table
      columns={[4, 3, 3, 3]}
      start={[1, [3, 2, 2, 2]]}
      width={[1, [3, 2, 2, 2]]}
      data={rows}
      index={false}
      sx={tableSx}
    />
  </Box>
)

const DataDownloads = () => {
  const statsBase = useStore((state) => state.riskConfig.vector.statsBase)

  return (
    <Section label='Data downloads'>
      <DownloadTable
        label='Building data'
        tooltip={
          <>
            Download risk data for all buildings in the selected county, census
            tract, or census block. Select a location on the map to enable these
            downloads. For more information about these files, including data
            schema, see the{' '}
            <Link
              sx={{ color: 'secondary' }}
              href='https://docs.carbonplan.org/ocr/en/latest/access-data.html#schema_2'
            >
              documentation
            </Link>
            .
          </>
        }
        rows={BUILDING_LEVELS.map(([level, label]) => [
          label,
          <Download key={level} level={level} />,
        ])}
      />
      <DownloadTable
        label='Summary stats'
        tooltip={
          <>
            Download summary statistics for every region at each level across
            the contiguous U.S. For more information about these files,
            including data schema, see the{' '}
            <Link
              sx={{ color: 'secondary' }}
              href='https://docs.carbonplan.org/ocr/en/latest/access-data.html#schema_1'
            >
              documentation
            </Link>
            .
          </>
        }
        rows={STATS_LEVELS.map(([level, label]) => [
          label,
          <Flex
            key={level}
            sx={{ gap: 3, flexWrap: 'wrap' }}
            role='group'
            aria-label={`Download ${label.toLowerCase()} summary data`}
          >
            <DownloadButton
              label='CSV'
              loading={false}
              href={`${statsBase}/${STATISTICS_PATHS[level]}/stats.csv`}
              ariaLabel={`Download ${label.toLowerCase()} summary data as CSV`}
            />
            <DownloadButton
              label='GeoJSON'
              loading={false}
              href={`${statsBase}/${STATISTICS_PATHS[level]}/stats.geojson`}
              ariaLabel={`Download ${label.toLowerCase()} summary data as GeoJSON`}
            />
          </Flex>,
        ])}
      />
    </Section>
  )
}

export default DataDownloads
