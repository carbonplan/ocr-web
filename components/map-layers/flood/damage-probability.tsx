import { Box, Flex } from 'theme-ui'

const DamageProbability = () => {
  return (
    <Flex sx={{ flexDirection: 'column', gap: 3 }}>
      <Box>
        The likelihood that a location sees damage from flash or riverine
        flooding over a 20-year period, when heavy rainfall or overflowing
        rivers and streams cause monetary losses, injuries, loss of life, or
        disruption to the economy. Values range from 0 to 100% and measure how
        closely a location resembles places where such damage has been reported.
        They are best read as a ranking, not as an annual probability, a flood
        depth, or a loss.
      </Box>
      <Box>
        We refit the U.S. Geological Survey’s flood damage model (Collins et al.
        2022) on NOAA reports of floods and flash floods from 2006 to 2025. A
        separate random forest for each of the 18 major U.S. watersheds learns
        from 11 predictors, including floodplain extent, terrain, land cover,
        road density, and heavy precipitation, and scores every 100 m grid cell.
      </Box>
      <Box>
        Because the model learns from reports, it carries their biases: damage
        in populated, well-observed places is more likely to be recorded. Areas
        inside the 100-year floodplain score near the top of the range. Values
        describe the landscape, not building-specific details, and do not
        account for future changes in climate.
      </Box>
    </Flex>
  )
}

export default DamageProbability
