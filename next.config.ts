import type { NextConfig } from "next"

// The page is known at build time, so the site ships as plain files in out/.
const nextConfig: NextConfig = { output: "export" }

export default nextConfig
