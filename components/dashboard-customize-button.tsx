'use client'

import { SlidersHorizontal } from '@/components/icons'
import { Button } from '@/components/ui/button'

export default function DashboardCustomizeButton() {
  return (
    <Button
      variant="secondary"
      onClick={() => window.dispatchEvent(new CustomEvent('toggle-dashboard-editor'))}
    >
      <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
      Personalizar
    </Button>
  )
}
