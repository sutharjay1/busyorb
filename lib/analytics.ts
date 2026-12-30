interface Events {
  /** The visitor took something home. */
  copied: { what: "install" | "react" | "javascript" }
}

declare global {
  interface Window {
    kobbe?: { track?: (name: string, props?: Record<string, string>) => void }
  }
}

/** Does nothing when the tracker is absent: in development, with an ad
 *  blocker, or when the visitor asks not to be tracked. */
export function track<K extends keyof Events>(name: K, props: Events[K]) {
  try {
    window.kobbe?.track?.(name, props)
  } catch {
    // Counting a copy must never break it.
  }
}
