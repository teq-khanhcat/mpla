export interface Place {
  id: string;
  name: string;
  category: string;
  priceVnd: number;
  openingTime: string;
  closingTime: string;
}

export interface ItineraryStop {
  place: Place;
  arrive: string;
  leave: string;
}

export interface Itinerary {
  stops: ItineraryStop[];
  costVnd: number;
  travelMinutes: number;
}

export type PlannerResult =
  | { success: true; itinerary: Itinerary }
  | { success: false; code: "invalid-time" | "no-match"; message: string };

export const samplePlaces: Place[] = [
  {
    id: "p1",
    name: "Bánh Mì Huỳnh Hoa",
    category: "Ăn uống",
    priceVnd: 60000,
    openingTime: "06:00",
    closingTime: "22:00",
  },
  {
    id: "p2",
    name: "The Workshop Coffee",
    category: "Cà phê",
    priceVnd: 90000,
    openingTime: "08:00",
    closingTime: "21:00",
  },
  {
    id: "p3",
    name: "Đường sách Nguyễn Văn Bình",
    category: "Thư giãn",
    priceVnd: 0,
    openingTime: "08:00",
    closingTime: "21:00",
  },
  {
    id: "p4",
    name: "Pizza 4P's",
    category: "Ăn uống",
    priceVnd: 180000,
    openingTime: "11:00",
    closingTime: "22:00",
  },
  {
    id: "p5",
    name: "Bưu điện Trung tâm",
    category: "Tham quan",
    priceVnd: 0,
    openingTime: "08:00",
    closingTime: "17:00",
  },
];

const STOP_DURATION_MINUTES = 60;
const TRAVEL_MINUTES = 15;

export function createItinerary(
  budgetVnd: number,
  startTime: string,
  endTime: string,
): PlannerResult {
  const startMinutes = toMinutes(startTime);
  const endMinutes = toMinutes(endTime);
  if (
    startMinutes === null ||
    endMinutes === null ||
    startMinutes >= endMinutes ||
    budgetVnd < 0
  ) {
    return {
      success: false,
      code: "invalid-time",
      message: "Hãy nhập thời gian hợp lệ và ngân sách không âm.",
    };
  }

  const stops: ItineraryStop[] = [];
  let currentMinutes = startMinutes;
  let costVnd = 0;

  for (const place of samplePlaces) {
    const placeOpening = toMinutes(place.openingTime);
    const placeClosing = toMinutes(place.closingTime);
    if (placeOpening === null || placeClosing === null) {
      continue;
    }

    const arriveMinutes = Math.max(currentMinutes, placeOpening);
    const leaveMinutes = arriveMinutes + STOP_DURATION_MINUTES;
    if (
      costVnd + place.priceVnd > budgetVnd ||
      arriveMinutes < startMinutes ||
      leaveMinutes > endMinutes ||
      leaveMinutes > placeClosing
    ) {
      continue;
    }

    stops.push({
      place,
      arrive: formatTime(arriveMinutes),
      leave: formatTime(leaveMinutes),
    });
    costVnd += place.priceVnd;
    currentMinutes = leaveMinutes + TRAVEL_MINUTES;

    if (stops.length === 2) {
      break;
    }
  }

  if (stops.length < 2) {
    return {
      success: false,
      code: "no-match",
      message: "Chưa tìm được đủ địa điểm phù hợp với ngân sách và thời gian.",
    };
  }

  return {
    success: true,
    itinerary: { stops, costVnd, travelMinutes: TRAVEL_MINUTES },
  };
}

function toMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return null;
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0");
  const remainingMinutes = (minutes % 60).toString().padStart(2, "0");
  return `${hours}:${remainingMinutes}`;
}
