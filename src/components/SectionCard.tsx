import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import type { CardProps } from "@mui/material/Card";
import type { ReactNode } from "react";

type SectionCardProps = Omit<CardProps, "children" | "component"> & {
  children: ReactNode;
};

export function SectionCard({ children, ...cardProps }: SectionCardProps) {
  return (
    <Card component="section" {...cardProps}>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
