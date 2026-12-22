import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface PageLayoutProps {
  children: ReactNode;
  description?: string;
  maxWidth?: "form" | "results";
  title: string;
}

export function PageLayout({
  children,
  description,
  maxWidth = "form",
  title,
}: PageLayoutProps) {
  return (
    <Box
      sx={(theme) => ({
        minHeight: "100vh",
        background: theme.mpla.backgrounds.createGroup,
      })}
    >
      <Stack
        component="main"
        spacing={3}
        sx={(theme) => ({
          boxSizing: "border-box",
          width: "100%",
          maxWidth:
            maxWidth === "form"
              ? theme.mpla.layout.formMaxWidth
              : theme.mpla.layout.resultsMaxWidth,
          mx: "auto",
          px: 2,
          py: 4,
        })}
      >
        <Box component="header">
          <Typography
            component="p"
            color="primary"
            sx={{ mb: 1, fontWeight: 700 }}
            variant="subtitle2"
          >
            mpla
          </Typography>
          <Typography component="h1" variant="h1">
            {title}
          </Typography>
          {description && (
            <Typography color="text.secondary" sx={{ mt: 1 }} variant="body1">
              {description}
            </Typography>
          )}
        </Box>
        {children}
      </Stack>
    </Box>
  );
}
