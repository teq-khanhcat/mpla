import { createTheme } from "@mui/material/styles";

const candyPalette = {
  primaryLight: "#8067F7",
  primaryTint: "#EFEAFF",
  butter: "#FFD166",
  mint: "#75D9B0",
  mintText: "#187A4F",
  peach: "#FF91A4",
  sky: "#A8C7FF",
  createGroupTint: "#FFD9E2",
  preferencesTint: "#CDF3E2",
  resultsTint: "#D3E3FF",
  confirmedTint: "#FFEDB8",
} as const;

type CandyPalette = typeof candyPalette;
interface MplaTheme {
  layout: {
    formMaxWidth: number;
    resultsMaxWidth: number;
  };
  backgrounds: {
    createGroup: string;
  };
}

declare module "@mui/material/styles" {
  interface Palette {
    candy: CandyPalette;
  }

  interface PaletteOptions {
    candy?: CandyPalette;
  }

  interface Theme {
    mpla: MplaTheme;
  }

  interface ThemeOptions {
    mpla?: MplaTheme;
  }
}

export const theme = createTheme({
  spacing: 8,
  palette: {
    primary: {
      main: "#6B4FE0",
      light: candyPalette.primaryLight,
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: candyPalette.peach,
    },
    background: {
      default: "#FFFBF6",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#241F3A",
      secondary: "#6B6785",
    },
    divider: "#E8E3F3",
    error: {
      main: "#C0392B",
    },
    candy: candyPalette,
  },
  typography: {
    fontFamily: "var(--font-be-vietnam-pro), Arial, sans-serif",
    h1: {
      fontSize: "24px",
      fontWeight: 700,
      lineHeight: 1.35,
    },
    h2: {
      fontSize: "20px",
      fontWeight: 600,
      lineHeight: 1.4,
    },
    body1: {
      fontSize: "14px",
      lineHeight: 1.6,
    },
    body2: {
      fontSize: "12px",
      lineHeight: 1.5,
    },
    caption: {
      fontSize: "12px",
      lineHeight: 1.5,
    },
    button: {
      fontSize: "16px",
      fontWeight: 600,
      lineHeight: 1.5,
      textTransform: "none",
    },
  },
  shape: {
    borderRadius: 14,
  },
  mpla: {
    layout: {
      formMaxWidth: 480,
      resultsMaxWidth: 640,
    },
    backgrounds: {
      createGroup: `linear-gradient(180deg, ${candyPalette.createGroupTint} 0%, #FFFBF6 100%)`,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          backgroundColor: "#FFFBF6",
          color: "#241F3A",
        },
        "*:focus-visible": {
          outline: "2px solid #6B4FE0",
          outlineOffset: 2,
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 48,
          borderRadius: 999,
          paddingInline: theme.spacing(3),
        }),
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 8px 24px rgba(107, 79, 224, 0.08)",
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: theme.spacing(2),
          "&:last-child": {
            paddingBottom: theme.spacing(2),
          },
          [theme.breakpoints.up("sm")]: {
            padding: theme.spacing(3),
            "&:last-child": {
              paddingBottom: theme.spacing(3),
            },
          },
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 999,
          fontWeight: 500,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: 48,
          borderRadius: 14,
        },
        input: {
          fontSize: "16px",
        },
        notchedOutline: {
          borderColor: "#E8E3F3",
        },
      },
    },
  },
});
