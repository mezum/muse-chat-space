// Every colour and visual setting on the client, in one place.
//
// To restyle the board, edit this file only. `AppearanceStyle` turns the
// values below into the CSS variables the components already reference
// (var(--bg), var(--surface), ...), so theme.css keeps only layout CSS:
// Tailwind imports, the type scale, and tap-target sizing. Component
// code reads the same object for the few values it needs in JS (avatar
// grounds, the sticker thumbnail canvas).

const light = {
  // Day: the same faint-orange monotone as the night theme below, in
  // light warm tints — a pale orange-tan wall, near-white warm notes,
  // deep warm-brown text — with high contrast throughout (body text is
  // roughly 15:1 on the notes, secondary text 6:1 or better).
  bg: "#f5eadb",
  wallText: "#2e1f13",
  wallDim: "#6a513c",
  surface: "#fffaf3",
  surfaceAlt: "#f8ecdb",
  text: "#2e1f13",
  dim: "#6d563f",
  border: "#dfc8a9",
  accent: "#b85510",
  onAccent: "#ffffff",
  crystal: "#a34d0a",
  onCrystal: "#ffffff",
  // My own bubble: a warm tan in both modes, so the orange stays a tint
  // rather than a full block; the accent orange remains on the send
  // button, rings, and pin/seen marks.
  mineSurface: "#efcf9f",
  onMine: "#2e1f13",
  minePin: "#8f4308",
  heart: "#c7431d",
  onHeart: "#ffffff",
  danger: "#b3261e",
} as const;

const dark: { [K in keyof typeof light]: string } = {
  // Night: a warm monotone — charcoal and warm greys with just a hint
  // of orange — and high contrast throughout (body text is roughly
  // 14:1 on the notes, secondary text 9:1 or better).
  bg: "#161210",
  wallText: "#fff7ed",
  wallDim: "#d9c3ab",
  surface: "#2b2320",
  surfaceAlt: "#3d322b",
  text: "#fff7ed",
  dim: "#dec9b2",
  border: "#6b5847",
  accent: "#ff9440",
  onAccent: "#241105",
  crystal: "#ffb26b",
  onCrystal: "#2a1608",
  mineSurface: "#5c4633",
  onMine: "#fff7ed",
  minePin: "#ffb37a",
  heart: "#ff7a59",
  onHeart: "#2a0f08",
  danger: "#ffa08a",
};

export const appearance = {
  light,
  dark,
  // Corner radius for cards and bubbles (the --radius variable).
  radius: "14px",
  // Fixed in both modes: popup scrims, the speech switch knob, and text
  // on danger-filled buttons.
  overlayStrong: "rgb(0 0 0 / 0.5)",
  overlaySoft: "rgb(0 0 0 / 0.45)",
  switchKnob: "#ffffff",
  onDanger: "#ffffff",
  fonts: {
    display: '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", system-ui, sans-serif',
    body: 'system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif',
  },
  avatar: {
    // Pastel grounds for initial-letter icons, picked by name so a
    // member keeps the same colour everywhere. Text is a fixed deep
    // brown, readable on every one of these in both modes.
    initialBackgrounds: [
      "#f7dcc4",
      "#f9e2ae",
      "#dceccb",
      "#cfe6dd",
      "#d3e4f5",
      "#e3d9f2",
      "#f6d7e0",
      "#f3d9c8",
    ],
    initialText: "#4a3220",
    cornerRadius: "32%",
    defaultSize: 40,
    pickerSize: 60,
    initialFontScale: 0.45,
  },
  sticker: {
    // JPEG has no transparency; a pale ground keeps light stickers
    // visible in the auto-tagger thumbnail.
    thumbnailBackground: "#fffaf3",
    // Page/preview arriving from the swipe direction.
    enterDistance: "28px",
    enterDuration: "180ms",
    enterFromOpacity: 0.35,
  },
} as const;

function cssVariables(palette: { [K in keyof typeof light]: string }): string {
  return [
    `--bg: ${palette.bg};`,
    `--wall-text: ${palette.wallText};`,
    `--wall-dim: ${palette.wallDim};`,
    `--surface: ${palette.surface};`,
    `--surface-alt: ${palette.surfaceAlt};`,
    `--text: ${palette.text};`,
    `--dim: ${palette.dim};`,
    `--border: ${palette.border};`,
    `--accent: ${palette.accent};`,
    `--on-accent: ${palette.onAccent};`,
    `--crystal: ${palette.crystal};`,
    `--on-crystal: ${palette.onCrystal};`,
    `--mine-surface: ${palette.mineSurface};`,
    `--on-mine: ${palette.onMine};`,
    `--mine-pin: ${palette.minePin};`,
    `--heart: ${palette.heart};`,
    `--on-heart: ${palette.onHeart};`,
    `--danger: ${palette.danger};`,
  ].join("\n    ");
}

const appearanceCss = `
  :root {
    color-scheme: light dark;
    ${cssVariables(appearance.light)}
    --radius: ${appearance.radius};
    --overlay-strong: ${appearance.overlayStrong};
    --overlay-soft: ${appearance.overlaySoft};
    --switch-knob: ${appearance.switchKnob};
    --on-danger: ${appearance.onDanger};
    --avatar-radius: ${appearance.avatar.cornerRadius};
    --space-surface: var(--surface);
    --space-surface-alt: var(--surface-alt);
    --space-muted: var(--dim);
    --space-border: var(--border);
    --space-accent: var(--accent);
  }

  @media (prefers-color-scheme: dark) {
    :root {
      ${cssVariables(appearance.dark)}
    }
  }

  .font-display {
    font-family: ${appearance.fonts.display};
  }

  body {
    font-family: ${appearance.fonts.body};
  }

  @keyframes sticker-enter-next {
    from {
      opacity: ${appearance.sticker.enterFromOpacity};
      transform: translateX(${appearance.sticker.enterDistance});
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes sticker-enter-prev {
    from {
      opacity: ${appearance.sticker.enterFromOpacity};
      transform: translateX(-${appearance.sticker.enterDistance});
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  .sticker-enter-next {
    animation: sticker-enter-next ${appearance.sticker.enterDuration} ease-out;
  }

  .sticker-enter-prev {
    animation: sticker-enter-prev ${appearance.sticker.enterDuration} ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    .sticker-enter-next,
    .sticker-enter-prev {
      animation: none;
    }
  }
`;

// Render once at the app root. The variables land in a plain <style>
// element, so they apply document-wide exactly as the old theme.css
// :root blocks did.
export function AppearanceStyle() {
  return <style>{appearanceCss}</style>;
}
