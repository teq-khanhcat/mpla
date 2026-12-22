"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { createItinerary, type Itinerary } from "@/lib/planner";

export default function Home() {
  const [budget, setBudget] = useState("150000");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("21:00");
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

  return (
    <Stack component="main" spacing={3} sx={{ maxWidth: 720, mx: "auto", p: 3, width: "100%" }}>
      <Stack spacing={1}>
        <Typography component="h1" variant="h3">
          Đi đâu cùng nhau?
        </Typography>
        <Typography color="text.secondary">
          Nhập ngân sách và thời gian để nhận một lịch trình mẫu ở Quận 1.
        </Typography>
      </Stack>

      <Card component="form" onSubmit={handleSubmit}>
        <CardContent>
          <Stack spacing={2}>
            <TextField
              required
              fullWidth
              label="Ngày đi"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              required
              fullWidth
              label="Ngân sách mỗi người (VND)"
              type="number"
              slotProps={{ htmlInput: { min: 0, step: 1000 } }}
              value={budget}
              onChange={(event) => {
                setBudget(event.target.value);
              }}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                required
                fullWidth
                label="Từ"
                type="time"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                required
                fullWidth
                label="Đến"
                type="time"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            <Button disabled={isSubmitting} type="submit" variant="contained" size="large">
              {isSubmitting ? <CircularProgress color="inherit" size={24} /> : "Tạo lịch trình"}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}
      {itinerary && (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography component="h2" variant="h5">
                Lịch trình gợi ý
              </Typography>
              {itinerary.stops.map((stop) => (
                <Stack key={stop.place.id} spacing={0.5}>
                  <Typography variant="subtitle1">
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
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
