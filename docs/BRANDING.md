# ChatterRoom Branding

## Logo

The ChatterRoom logo combines a pirate skull with a chat bubble, representing secure communication and the project's pirate-inspired identity.

### Logo files

- `client/public/logo.svg` — Primary logo, including the wordmark.
- `client/public/favicon.svg` — Compact skull icon for browser tabs.

### Usage guidelines

- Use the primary logo where the full ChatterRoom identity is needed.
- Use the favicon for browser tabs and compact application icons.
- Preserve the SVG aspect ratio when resizing.
- Do not stretch, distort or unnecessarily modify the artwork.
- Ensure sufficient contrast against the surrounding background.

## Colour Palette

| Colour       | Hex       | Usage                      |
| ------------ | --------- | -------------------------- |
| Dark Navy    | `#0B111A` | Main dark background       |
| Slate Navy   | `#141C2B` | Cards and logo elements    |
| Slate Border | `#334155` | Logo bubble outline        |
| Amber        | `#F59E11` | Primary brand accent       |
| Light Amber  | `#F9B233` | Secondary logo details     |
| Light Text   | `#F1F5F9` | Logo wordmark in dark mode |

## Theme Support

ChatterRoom supports light and dark themes.

The SVG logo uses `prefers-color-scheme` to adjust its appearance according to the user's system colour preference.

- Light mode: dark wordmark with a slate bubble outline.
- Dark mode: light wordmark with an amber bubble outline.

The favicon also uses theme-aware bubble styling to maintain visibility against different browser-tab backgrounds.

## Asset Locations

client/
└── public/
├── logo.svg
└── favicon.svg

## Social Preview

The repository's GitHub social preview is maintained at:
docs/
└── assets/
└── social-preview.svg

Recommended dimensions: 1280 × 640 pixels.
