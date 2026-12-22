import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";

export type ChipTone = "neutral" | "peach" | "butter" | "mint" | "sky";

export interface ChipOption {
  label: string;
  tone?: ChipTone;
}

interface ChipSelectProps {
  "aria-label"?: string;
  label: string;
  onAdd: () => void;
  onChange: (selected: string[]) => void;
  options: readonly ChipOption[];
  value: readonly string[];
}

export function ChipSelect({
  "aria-label": ariaLabel,
  label,
  onAdd,
  onChange,
  options,
  value,
}: ChipSelectProps) {
  function toggleOption(option: ChipOption) {
    onChange(
      value.includes(option.label)
        ? value.filter((selected) => selected !== option.label)
        : [...value, option.label],
    );
  }

  return (
    <Stack spacing={1}>
      <span>{label}</span>
      <Box
        aria-label={ariaLabel ?? label}
        role="group"
        sx={(theme) => ({
          display: "flex",
          flexWrap: "wrap",
          gap: theme.spacing(1),
        })}
      >
        {options.map((option) => {
          const isSelected = value.includes(option.label);
          const tone = option.tone ?? "neutral";

          return (
            <Chip
              key={option.label}
              clickable
              label={option.label}
              onClick={() => {
                toggleOption(option);
              }}
              aria-pressed={isSelected}
              sx={(theme) => ({
                backgroundColor: isSelected
                  ? tone === "neutral"
                    ? theme.palette.candy.primaryTint
                    : theme.palette.candy[tone]
                  : theme.palette.background.paper,
                border: 1,
                borderColor: isSelected ? "transparent" : theme.palette.divider,
                color: theme.palette.text.primary,
              })}
            />
          );
        })}
        <Button onClick={onAdd} variant="text">
          + Thêm
        </Button>
      </Box>
    </Stack>
  );
}
