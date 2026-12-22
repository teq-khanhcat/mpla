import Button from "@mui/material/Button";
import type { ButtonProps } from "@mui/material/Button";
import type { ReactNode } from "react";

type OutlineButtonProps = Omit<ButtonProps, "children" | "variant"> & {
  children: ReactNode;
};

export function OutlineButton({ children, ...buttonProps }: OutlineButtonProps) {
  return (
    <Button variant="outlined" {...buttonProps}>
      {children}
    </Button>
  );
}
