import { create } from 'zustand'

export type SidebarVariant = 'current' | 'zarr-block' | 'zarr-tint'

export const SIDEBAR_VARIANTS: {
  id: SidebarVariant
  label: string
  summary: string
}[] = [
  {
    id: 'current',
    label: 'Current',
    summary: 'Staging baseline',
  },
  {
    id: 'zarr-block',
    label: '1 · Full-bleed (hinted)',
    summary:
      'Polished full-bleed hinted block: unified hover, muted active badges, flush rhythm',
  },
  {
    id: 'zarr-tint',
    label: '2 · Hazard tint',
    summary:
      'Full-bleed hazard accent color at 13% selected / 7% hover instead of hinted',
  },
]

export const isSidebarVariant = (value: unknown): value is SidebarVariant =>
  typeof value === 'string' && SIDEBAR_VARIANTS.some((v) => v.id === value)

type SidebarVariantStore = {
  variant: SidebarVariant
  setVariant: (variant: SidebarVariant) => void
}

export const useSidebarVariant = create<SidebarVariantStore>((set) => ({
  variant: 'zarr-block',
  setVariant: (variant) => {
    set({ variant })
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (variant === 'current') {
        url.searchParams.delete('variant')
      } else {
        url.searchParams.set('variant', variant)
      }
      window.history.replaceState({}, '', url.toString())
    }
  },
}))
