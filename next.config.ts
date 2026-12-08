import type { NextConfig } from 'next';

/**
 * Repo name for a GitHub Pages project site (https://<user>.github.io/<repo>).
 *
 * Left empty in local dev so the app is served from '/'; set it at build time
 * so every asset URL is prefixed with the repo subpath:
 *
 *   NEXT_PUBLIC_BASE_PATH=ironlog npm run build
 *
 * NEXT_PUBLIC_ makes the same value available to client code (service worker
 * registration, manifest link) — see src/lib/basePath.ts.
 */
const repo = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/^\/+|\/+$/g, '');

const nextConfig: NextConfig = {
  // Produces a fully static `out/` folder that can be hosted anywhere.
  output: 'export',
  // GitHub Pages serves /route from /route/index.html.
  trailingSlash: true,
  // No image optimization service on static hosting.
  images: { unoptimized: true },
  // Linting is intentionally not part of the build (TypeScript still is, and
  // it fails the build on errors). Add ESLint separately if you want it.
  eslint: { ignoreDuringBuilds: true },
  ...(repo ? { basePath: `/${repo}`, assetPrefix: `/${repo}/` } : {}),
};

export default nextConfig;
