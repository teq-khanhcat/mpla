"use client";

import { useState } from "react";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ChipSelect, type ChipOption } from "@/components/ChipSelect";
import { FormField } from "@/components/FormField";
import { OutlineButton } from "@/components/OutlineButton";
import { PageLayout } from "@/components/PageLayout";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SectionCard } from "@/components/SectionCard";
import { createItinerary, type Itinerary } from "@/lib/planner";

const initialInterestOptions = [
  { label: "Ăn uống", tone: "peach" },
  { label: "Cà phê", tone: "butter" },
  { label: "Mua sắm", tone: "mint" },
  { label: "Đi dạo", tone: "sky" },
] satisfies readonly ChipOption[];

export default function Home() {
  const [budget, setBudget] = useState("150000");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("21:00");
  const [interestOptions, setInterestOptions] = useState<ChipOption[]>([
    ...initialInterestOptions,
  ]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setItinerary(null);

    const budgetVnd = Number(budget);
    if (!date || !Number.isInteger(budgetVnd) || budgetVnd < 0) {
      setError("Hãy nhập ngày và ngân sách hợp lệ.");
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const result = createItinerary(budgetVnd, startTime, endTime);
      if (result.success) {
        setItinerary(result.itinerary);
      } else {
        setError(result.message);
      }
      setIsSubmitting(false);
    }, 250);
  }

  function handleAddInterest() {
    setInterestOptions((currentOptions) =>
      currentOptions.some((option) => option.label === "Khác")
        ? currentOptions
        : [...currentOptions, { label: "Khác" }],
    );
  }

  function handleReset() {
    setBudget("150000");
    setDate("");
    setStartTime("17:00");
    setEndTime("21:00");
    setInterestOptions([...initialInterestOptions]);
    setSelectedInterests([]);
    setItinerary(null);
    setError(null);
  }

  return (
    <PageLayout
      description="Nhập ngân sách và thời gian để nhận một lịch trình mẫu ở Quận 1."
      maxWidth="results"
      title="Đi đâu cùng nhau?"
    >
      <form onSubmit={handleSubmit}>
        <SectionCard>
          <Stack spacing={2}>
            <FormField
              required
              label="Ngày đi"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <FormField
              required
              label="Ngân sách mỗi người (VND)"
              type="number"
              slotProps={{ htmlInput: { min: 0, step: 1000 } }}
              value={budget}
              onChange={(event) => {
                setBudget(event.target.value);
              }}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <FormField
                required
                label="Từ"
                type="time"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <FormField
                required
                label="Đến"
                type="time"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            <ChipSelect
              label="Sở thích (bản xem trước)"
              options={interestOptions}
              onAdd={handleAddInterest}
              onChange={setSelectedInterests}
              value={selectedInterests}
            />
            <Typography color="text.secondary" variant="caption">
              Lựa chọn sở thích chỉ minh họa giao diện; lịch trình mẫu hiện dùng ngân sách và thời gian.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <PrimaryButton isLoading={isSubmitting} type="submit">
                Tạo lịch trình
              </PrimaryButton>
              <OutlineButton disabled={isSubmitting} onClick={handleReset} type="button">
                Đặt lại
              </OutlineButton>
            </Stack>
          </Stack>
        </SectionCard>
      </form>

      {error && (
        <SectionCard>
          <Typography aria-live="polite" color="error" role="alert">
            {error}
          </Typography>
        </SectionCard>
      )}
      {itinerary && (
        <SectionCard>
          <Stack spacing={2}>
            <Typography component="h2" variant="h2">
              Lịch trình gợi ý
            </Typography>
            {itinerary.stops.map((stop) => (
              <Stack key={stop.place.id} spacing={0.5}>
                <Typography component="h3" variant="subtitle1">
                  {stop.arrive} - {stop.leave}: {stop.place.name}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  {stop.place.category} · Ước tính {stop.place.priceVnd.toLocaleString("vi-VN")} ₫
                </Typography>
              </Stack>
            ))}
            <Typography>
              Tổng chi phí ước tính: {itinerary.costVnd.toLocaleString("vi-VN")} ₫/người
            </Typography>
            <Typography color="text.secondary" variant="body2">
              Thời gian di chuyển ước tính giữa các điểm: {itinerary.travelMinutes} phút
            </Typography>
          </Stack>
        </SectionCard>
      )}
    </PageLayout>
  );
}
