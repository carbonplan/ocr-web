import { ReactNode } from 'react'
import { Box, Flex, useThemeUI } from 'theme-ui'
import { mix } from '@theme-ui/color'
import AnimateHeight from 'react-animate-height'
import { useStore } from '@/lib/store'
import { useSidebarVariant } from '@/lib/sidebar-variant'
import ValueBadge, { Props as ValueBadgeProps } from '../value-badge'
import EyeCheckbox from '../eye-checkbox'
import MapLayer from './map-layer'

export interface LayerItem extends ValueBadgeProps {
  id: string
  group: string
  label: string
  checked: boolean
  setChecked: () => void
  children?: ReactNode
}

// Edge-to-edge bleed matching MobileDrawer (px: 4) and Sidebar (px: [4, 5, 5, 6])
const FULL_BLEED_MX = [-4, -4, -5, -6]
const FULL_BLEED_PX = [4, 4, 5, 6]

const FullBleedBlockView = ({
  items,
  hazardTint = false,
}: {
  items: LayerItem[]
  hazardTint?: boolean
}) => {
  const { theme } = useThemeUI()
  const accentColor = useStore((s) => s.riskConfig.accentColor)
  const surfaceBg = hazardTint
    ? mix(accentColor, 'background', 0.13)(theme)
    : mix('muted', 'hinted', 0.3)(theme)
  const hoverBg = hazardTint
    ? mix(accentColor, 'background', 0.07)(theme)
    : mix('hinted', 'background', 0.65)(theme)
  const mutedRaw = String(
    theme.rawColors?.muted ?? 'var(--theme-ui-colors-muted)',
  )

  const lastChecked = items[items.length - 1]?.checked ?? false

  return (
    <Flex
      sx={{
        flexDirection: 'column',
        pt: 1,
        pb: lastChecked ? 0 : 2,
        mb: -3,
        mx: FULL_BLEED_MX,
      }}
    >
      {items.map((item) => {
        const {
          id,
          group,
          label,
          checked,
          color,
          setChecked,
          children,
          ...badgeProps
        } = item
        void group

        return (
          <Box
            key={id}
            onClick={!checked ? setChecked : undefined}
            sx={{
              px: FULL_BLEED_PX,
              py: checked ? 3 : '8px',
              bg: checked ? surfaceBg : 'transparent',
              transition: 'background-color 0.15s',
              ...(checked
                ? {
                    '--ocr-layer-bg': surfaceBg,
                    '--ocr-badge-bg': mutedRaw,
                  }
                : {
                    cursor: 'pointer',
                    '&:hover': {
                      bg: hoverBg,
                      '--ocr-badge-bg': mutedRaw,
                    },
                    '&:hover .layer-label': {
                      color: 'primary',
                    },
                    '&:hover .layer-eye svg': {
                      stroke: 'primary',
                    },
                  }),
            }}
          >
            <Flex
              as='label'
              sx={{
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2,
                cursor: checked ? 'default' : 'pointer',
              }}
            >
              <Box
                className='layer-label'
                sx={{
                  color: checked ? 'primary' : 'secondary',
                  transition: 'color 0.15s',
                  fontFamily: 'faux',
                  letterSpacing: 'faux',
                  userSelect: 'none',
                }}
              >
                {label}
              </Box>
              <Flex
                className='layer-eye'
                sx={{ gap: 2, alignItems: 'center', flexShrink: 0 }}
              >
                <ValueBadge
                  {...badgeProps}
                  color={checked ? color : undefined}
                  sx={{ flexShrink: 0, mb: 0 }}
                />
                <EyeCheckbox
                  checked={checked}
                  onChange={() => (checked ? null : setChecked())}
                  aria-label={`Toggle ${label} visibility`}
                />
              </Flex>
            </Flex>
            <AnimateHeight
              duration={100}
              height={checked ? 'auto' : 0}
              easing={'linear'}
            >
              <Box sx={{ pt: '10px' }}>{children}</Box>
            </AnimateHeight>
          </Box>
        )
      })}
    </Flex>
  )
}

const LayerList = ({ items }: { items: LayerItem[] }) => {
  const variant = useSidebarVariant((s) => s.variant)

  switch (variant) {
    case 'current':
      return (
        <Flex sx={{ flexDirection: 'column', py: 2, gap: 3 }}>
          {items.map((item) => {
            const { id, group, ...props } = item
            void group
            return <MapLayer key={id} {...props} />
          })}
        </Flex>
      )
    case 'zarr-block':
      return <FullBleedBlockView items={items} />
    case 'zarr-tint':
      return <FullBleedBlockView items={items} hazardTint />
  }
}

export default LayerList
