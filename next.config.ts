import type { NextConfig } from "next";

// GitHub Pages serves plain files, so `next build` writes the whole site to out/
const config: NextConfig = { output: "export" };

export default config;
