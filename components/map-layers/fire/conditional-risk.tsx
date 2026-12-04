import { Box, Flex } from 'theme-ui'

const ConditionalRisk = () => {
  return (
    <Flex sx={{ flexDirection: 'column', gap: 3 }}>
      <Box>
        The expected relative loss in structure value if a wildfire were to
        occur at a given location. This is the consequence of fire to the
        structure, as opposed to its likelihood. Values range from 0 to 100%.
      </Box>
      <Box>
        Conditional risk combines modeled flame lengths with the local
        vegetation. Taller flames and denser fuels cause greater losses, with
        trees causing the most damage, followed by shrubs, then grasses. We use
        this data directly from the U.S. Forest Service’s Wildfire Risk to
        Communities project.
      </Box>
      <Box>
        It applies to a generic structure and does not account for
        building-specific details, like construction materials or home
        hardening. Sharp boundaries between burnable and non-burnable land, such
        as roads or patches of trees, can cause neighboring locations to have
        very different values.
      </Box>
    </Flex>
  )
}

export default ConditionalRisk
