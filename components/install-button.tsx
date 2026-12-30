"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { track } from "@/lib/analytics"
import { useIcons } from "@/lib/icon-context"
import { installCommand } from "@/lib/site"

const labels = {
  idle: "Copy install command",
  copied: "Copied",
  failed: "Copy failed",
}

export function InstallButton() {
  const icons = useIcons()
  const [status, setStatus] = useState<keyof typeof labels>("idle")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(installCommand)
      setStatus("copied")
      track("copied", { what: "install" })
    } catch {
      setStatus("failed")
    }
    timer.current = setTimeout(() => setStatus("idle"), 1800)
  }

  return (
    <>
      <Button
        leadingIcon={status === "copied" ? icons.check : icons.copy}
        onClick={copy}
      >
        {/* Every label sits in one cell, so the button keeps its width. */}
        <span className="grid justify-items-start">
          {Object.entries(labels).map(([key, label]) => (
            <span
              key={key}
              aria-hidden={key !== status}
              className="col-start-1 row-start-1 aria-hidden:invisible"
            >
              {label}
            </span>
          ))}
        </span>
      </Button>
      <span role="status" className="sr-only">
        {status === "idle" ? "" : labels[status]}
      </span>
    </>
  )
}
