"use client"

import { Moon, Sun } from "@keyline-icons/react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"
import { keyline } from "@/lib/icons-keyline"

const Dark = keyline(Moon)
const Light = keyline(Sun)

export function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Tooltip content="Light or dark" shortcut="D" side="bottom">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Switch between light and dark"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      >
        {/* Both are drawn and CSS picks one: the server does not know the theme. */}
        <Dark size={16} className="dark:hidden" />
        <Light size={16} className="hidden dark:block" />
      </Button>
    </Tooltip>
  )
}
