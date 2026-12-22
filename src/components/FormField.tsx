import TextField from "@mui/material/TextField";
import type { TextFieldProps } from "@mui/material/TextField";
import type { ReactNode } from "react";

type FormFieldProps = Omit<TextFieldProps, "error" | "helperText"> & {
  errorMessage?: string;
  hint?: ReactNode;
};

export function FormField({
  errorMessage,
  hint,
  ...textFieldProps
}: FormFieldProps) {
  const helperContent = errorMessage ?? hint;

  return (
    <TextField
      fullWidth
      {...textFieldProps}
      error={Boolean(errorMessage)}
      helperText={
        helperContent ? (
          <span aria-live={errorMessage ? "polite" : undefined}>{helperContent}</span>
        ) : undefined
      }
    />
  );
}
