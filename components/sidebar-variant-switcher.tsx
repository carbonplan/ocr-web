import { useEffect } from 'react'
import { Box, Flex } from 'theme-ui'
import { useStore } from '@/lib/store'
import {
  SIDEBAR_VARIANTS,
  isSidebarVariant,
  useSidebarVariant,
} from '@/lib/sidebar-variant'

const SidebarVariantSwitcher = () => {
  const variant = useSidebarVariant((s) => s.variant)
  const setVariant = useSidebarVariant((s) => s.setVariant)
  const sidebarWidth = useStore((s) => s.sidebarWidth)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const param = new URLSearchParams(window.location.search).get('variant')
    if (isSidebarVariant(param)) {
      setVariant(param)
    }
  }, [setVariant])

  const activeMeta = SIDEBAR_VARIANTS.find((v) => v.id === variant)

  return (
    <Box
      role='region'
      aria-label='Sidebar hierarchy exploration'
      sx={{
        position: 'fixed',
        top: ['64px', '64px', '68px', '68px'],
        left: [
          '12px',
          '16px',
          sidebarWidth ? `${sidebarWidth + 16}px` : '16px',
          sidebarWidth ? `${sidebarWidth + 16}px` : '16px',
        ],
        zIndex: 4000,
        bg: 'background',
        border: '1px solid',
        borderColor: 'muted',
        px: 3,
        py: 2,
        maxWidth: ['calc(100vw - 24px)', 'calc(100vw - 32px)', 'none'],
      }}
    >
      <Flex
        sx={{
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box
          sx={{
            fontFamily: 'mono',
            letterSpacing: 'mono',
            fontSize: 0,
            textTransform: 'uppercase',
            color: 'secondary',
            mr: 1,
          }}
        >
          Sidebar
        </Box>
        {SIDEBAR_VARIANTS.map((item) => {
          const active = item.id === variant
          return (
            <Box
              key={item.id}
              as='button'
              aria-pressed={active}
              onClick={() => setVariant(item.id)}
              sx={{
                appearance: 'none',
                border: '1px solid',
                borderColor: active ? 'primary' : 'muted',
                bg: active ? 'hinted' : 'transparent',
                color: active ? 'primary' : 'secondary',
                fontFamily: 'mono',
                letterSpacing: 'mono',
                fontSize: 0,
                textTransform: 'uppercase',
                px: 2,
                py: '3px',
                cursor: 'pointer',
                transition:
                  'color 0.15s, border-color 0.15s, background-color 0.15s',
                '&:hover': {
                  color: 'primary',
                  borderColor: active ? 'primary' : 'secondary',
                },
              }}
            >
              {item.label}
            </Box>
          )
        })}
      </Flex>
      {activeMeta && (
        <Box
          sx={{
            mt: 1,
            fontFamily: 'body',
            fontSize: 0,
            color: 'secondary',
          }}
        >
          {activeMeta.summary}
        </Box>
      )}
    </Box>
  )
}

export default SidebarVariantSwitcher
