/// <reference types="@openedx/frontend-base" />

// Asset module declarations (`*.svg`, `*.png`, `*.json`) live in `src/custom.d.ts`, so the package build sees them too.

declare module 'site.config' {
  export default SiteConfig;
}
