import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import type { ButtonProps } from "@mui/material/Button";
import type { ReactNode } from "react";

interface PrimaryButtonProps extends Omit<ButtonProps, "children" | "variant"> {
  children: ReactNode;
  isLoading?: boolean;
}

export function PrimaryButton({
  children,
  disabled,
  isLoading = false,
  startIcon,
  ...buttonProps
}: PrimaryButtonProps) {
  return (
    <Button
      variant="contained"
      disabled={(disabled ?? false) || isLoading}
      aria-busy={isLoading || undefined}
      startIcon={
        isLoading ? (
          <CircularProgress color="inherit" size="1em" />
        ) : (
          startIcon
        )
      }
      {...buttonProps}
    >
      {children}
    </Button>
  );
}
