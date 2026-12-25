// Every colour and visual setting on the client, in one place.
//
// Theme colour is chosen from the presets below at creation time:
// point `selectedTheme` at a preset to use it as-is, or spread a
// preset and override individual values to fine-tune it, e.g.
//
//   const selectedTheme: ThemePreset = {
//     ...themePresets.lightBlue,
//     light: { ...themePresets.lightBlue.light, accent: "#0b7a75" },
//   };
//
// A fully custom theme is just another ThemePreset value. Keep body
// text at roughly 12:1 or better against `surface` and secondary
// text (`dim`, `wallDim`) at 6:1 or better against its ground, in
// both modes, as the presets do.
//
// `AppearanceStyle` turns the values into the CSS variables the
// components already reference (var(--bg), var(--surface), ...), so
// theme.css keeps only layout CSS: Tailwind imports, the type scale,
// and tap-target sizing. Component code reads the same object for the
// few values it needs in JS (avatar grounds, the sticker thumbnail
// canvas).

type Palette = {
  bg: string;
  wallText: string;
  wallDim: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  dim: string;
  border: string;
  accent: string;
  onAccent: string;
  crystal: string;
  onCrystal: string;
  // My own bubble, tinted rather than a full accent block; the accent
  // itself stays on the send button, rings, and pin/seen marks.
  mineSurface: string;
  onMine: string;
  minePin: string;
  heart: string;
  onHeart: string;
  danger: string;
  onDanger: string;
};

export type ThemePreset = {
  light: Palette;
  dark: Palette;
  // Pastel grounds for initial-letter icons, picked by name so a
  // member keeps the same colour everywhere, plus the fixed text
  // colour readable on every one of them in both modes.
  avatarInitialBackgrounds: [string, ...string[]];
  avatarInitialText: string;
  // JPEG has no transparency; a pale ground keeps light stickers
  // visible in the auto-tagger thumbnail.
  stickerThumbnailBackground: string;
};

export const themePresets = {
  // Pale orange: a faint-orange monotone in both modes — a pale
  // orange-tan wall and warm white notes by day, charcoal and warm
  // greys with a hint of orange by night.
  paleOrange: {
    light: {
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
      mineSurface: "#efcf9f",
      onMine: "#2e1f13",
      minePin: "#8f4308",
      heart: "#c7431d",
      onHeart: "#ffffff",
      danger: "#b3261e",
      onDanger: "#ffffff",
    },
    dark: {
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
      onDanger: "#2a0f08",
    },
    avatarInitialBackgrounds: [
      "#f7dcc4",
      "#f9e2ae",
      "#dceccb",
      "#cfe6dd",
      "#d3e4f5",
      "#e3d9f2",
      "#f6d7e0",
      "#f3d9c8",
    ],
    avatarInitialText: "#4a3220",
    stickerThumbnailBackground: "#fffaf3",
  },

  // Light blue: the same structure in cool tints — a pale blue wall
  // and near-white blue notes by day, deep blue-grey by night. The
  // heart stays red; it is a reaction, not part of the theme hue.
  lightBlue: {
    light: {
      bg: "#e2edf7",
      wallText: "#132a3f",
      wallDim: "#3d576e",
      surface: "#f7fbff",
      surfaceAlt: "#e7f0f9",
      text: "#132a3f",
      dim: "#47637d",
      border: "#b7d0e5",
      accent: "#1466ad",
      onAccent: "#ffffff",
      crystal: "#0f5c9e",
      onCrystal: "#ffffff",
      mineSurface: "#bcd9f2",
      onMine: "#132a3f",
      minePin: "#0f5c9e",
      heart: "#c7431d",
      onHeart: "#ffffff",
      danger: "#b3261e",
      onDanger: "#ffffff",
    },
    dark: {
      bg: "#0f161e",
      wallText: "#eef6fd",
      wallDim: "#b4cbdf",
      surface: "#1c2834",
      surfaceAlt: "#293746",
      text: "#eef6fd",
      dim: "#bfd5e8",
      border: "#44596d",
      accent: "#5eb1f2",
      onAccent: "#0a1c2c",
      crystal: "#8fc7f7",
      onCrystal: "#0d2236",
      mineSurface: "#2e4a63",
      onMine: "#eef6fd",
      minePin: "#9fd0fa",
      heart: "#ff7a59",
      onHeart: "#2a0f08",
      danger: "#ffa08a",
      onDanger: "#2a0f08",
    },
    avatarInitialBackgrounds: [
      "#d3e4f5",
      "#cfe6dd",
      "#dceccb",
      "#e3d9f2",
      "#f6d7e0",
      "#f9e2ae",
      "#c9e2f2",
      "#d8e6f5",
    ],
    avatarInitialText: "#24384a",
    stickerThumbnailBackground: "#f7fbff",
  },

  // Achromatic: no hue anywhere in the theme — every value below is
  // a pure grey, including the heart, danger, and initial-letter
  // grounds. (Posted stickers and icon images keep their own colours;
  // those are members' content, not the theme.)
  achromatic: {
    light: {
      bg: "#ececec",
      wallText: "#1a1a1a",
      wallDim: "#545454",
      surface: "#ffffff",
      surfaceAlt: "#f0f0f0",
      text: "#1a1a1a",
      dim: "#595959",
      border: "#cfcfcf",
      accent: "#333333",
      onAccent: "#ffffff",
      crystal: "#262626",
      onCrystal: "#ffffff",
      mineSurface: "#d9d9d9",
      onMine: "#1a1a1a",
      minePin: "#333333",
      heart: "#404040",
      onHeart: "#ffffff",
      danger: "#262626",
      onDanger: "#ffffff",
    },
    dark: {
      bg: "#121212",
      wallText: "#f5f5f5",
      wallDim: "#c8c8c8",
      surface: "#242424",
      surfaceAlt: "#333333",
      text: "#f5f5f5",
      dim: "#d4d4d4",
      border: "#555555",
      accent: "#e8e8e8",
      onAccent: "#161616",
      crystal: "#d9d9d9",
      onCrystal: "#161616",
      mineSurface: "#404040",
      onMine: "#f5f5f5",
      minePin: "#e8e8e8",
      heart: "#f0f0f0",
      onHeart: "#161616",
      danger: "#f5f5f5",
      onDanger: "#161616",
    },
    avatarInitialBackgrounds: [
      "#e3e3e3",
      "#d9d9d9",
      "#e8e8e8",
      "#d4d4d4",
      "#dedede",
      "#cfcfcf",
      "#e6e6e6",
      "#dcdcdc",
    ],
    avatarInitialText: "#333333",
    stickerThumbnailBackground: "#ffffff",
  },
} satisfies Record<string, ThemePreset>;

// The theme this board uses. At creation time, point this at the
// preset the user picked (or at a spread-and-override variant of one).
const selectedTheme: ThemePreset = themePresets.paleOrange;

export const appearance = {
  light: selectedTheme.light,
  dark: selectedTheme.dark,
  // Corner radius for cards and bubbles (the --radius variable).
  radius: "14px",
  // Fixed in both modes: popup scrims and the speech switch knob.
  overlayStrong: "rgb(0 0 0 / 0.5)",
  overlaySoft: "rgb(0 0 0 / 0.45)",
  switchKnob: "#ffffff",
  fonts: {
    display: '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", system-ui, sans-serif',
    body: 'system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif',
  },
  avatar: {
    initialBackgrounds: selectedTheme.avatarInitialBackgrounds,
    initialText: selectedTheme.avatarInitialText,
    cornerRadius: "32%",
    defaultSize: 40,
    pickerSize: 60,
    initialFontScale: 0.45,
  },
  sticker: {
    thumbnailBackground: selectedTheme.stickerThumbnailBackground,
    // Page/preview arriving from the swipe direction.
    enterDistance: "28px",
    enterDuration: "180ms",
    enterFromOpacity: 0.35,
  },
} as const;

function cssVariables(palette: Palette): string {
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
    `--on-danger: ${palette.onDanger};`,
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
