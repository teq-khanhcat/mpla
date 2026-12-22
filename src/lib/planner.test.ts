import { describe, expect, it } from "vitest";
import { createItinerary } from "./planner";

describe("createItinerary", () => {
  it("returns two stops within the budget and time window", () => {
    const result = createItinerary(150000, "17:00", "21:00");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.itinerary.stops).toHaveLength(2);
      expect(result.itinerary.costVnd).toBeLessThanOrEqual(150000);
      expect(result.itinerary.stops.at(-1)?.leave).toBe("19:15");
    }
  });

  it("reports a blocking constraint when the budget is too low", () => {
    expect(createItinerary(0, "17:00", "21:00")).toMatchObject({
      success: false,
      code: "no-match",
    });
  });

  it("rejects an invalid time window", () => {
    expect(createItinerary(150000, "21:00", "17:00")).toMatchObject({
      success: false,
      code: "invalid-time",
    });
  });
});
