"use client"

import { ThemeProvider } from "@/components/theme-provider"
import { FluidProvider } from "@/lib/fluid-provider"
import { keylineIcons } from "@/lib/icons-keyline"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="dark" enableSystem={false}>
      <FluidProvider shape="rounded" size="default" icons={keylineIcons}>
        {children}
      </FluidProvider>
    </ThemeProvider>
  )
}
