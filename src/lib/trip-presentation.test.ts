import { describe, expect, it } from "vitest";
import { groupTrips, tripBudget, tripDate, tripDuration, tripStatus } from "./trip-presentation";
describe("Apresentação pt-BR das viagens", () => {
  it("humaniza a data sem deslocamento de timezone", () => {
    expect(tripDate("2030-05-01")).toBe("1 de maio de 2030");
  });
  it("conta dias incluindo o primeiro e último, sem erro no horário de verão", () => {
    expect(tripDuration("2030-05-01", "2030-05-01")).toBe("1 dia");
    expect(tripDuration("2030-05-01", "2030-05-15")).toBe("15 dias");
    expect(tripDuration("2024-03-30", "2024-04-01")).toBe("3 dias");
  });
  it("distingue status, incluindo limites das datas", () => {
    expect(tripStatus("2030-05-01", "2030-05-15", "2030-04-30").label).toBe("Planejada");
    for (const date of ["2030-05-01", "2030-05-15"]) expect(tripStatus("2030-05-01", "2030-05-15", date).label).toBe("Em viagem");
    expect(tripStatus("2030-05-01", "2030-05-15", "2030-05-16").label).toBe("Anterior");
    expect(tripStatus("2030-05-01", "2030-05-15", "2030-05-16", "en-US").label).toBe("Past");
  });
  it("formata orçamento zero, ausente e moedas diferentes", () => {
    expect(tripBudget(2500.5, "BRL").replace(/\s/g, " ")).toBe("R$ 2.500,50");
    expect(tripBudget(0, "BRL")).toContain("0,00");
    expect(tripBudget(null, "BRL")).toBe("Não informado");
    expect(tripBudget(100, "EUR")).toContain("100,00");
    expect(tripBudget(100, "inválida")).toBe("Não informado");
  });
});

const today = "2026-12-06";
const trip = (id: string, start_date: string, end_date: string) => ({ id, start_date, end_date });

describe("groupTrips", () => {
  it("sorts upcoming by departure and past by completion without changing the query data", () => {
    const latestCompletion = trip("latest-completion", "2026-10-01", "2026-12-05");
    const latestPastDeparture = trip("latest-departure", "2026-11-25", "2026-12-01");
    const next = trip("next", "2026-12-07", "2026-12-09");
    const later = trip("later", "2026-12-15", "2026-12-20");
    const input = Object.freeze([later, latestPastDeparture, next, latestCompletion]);

    expect(groupTrips(input, today)).toEqual({
      inProgress: [],
      upcoming: [next, later],
      past: [latestCompletion, latestPastDeparture],
    });
  });

  it("keeps overlapping trips and puts the most recently started one first, with stable ties", () => {
    const earlier = trip("earlier", "2026-12-01", "2026-12-09");
    const newer = trip("a", "2026-12-05", "2026-12-08");
    const sameStart = trip("b", "2026-12-05", "2026-12-10");

    expect(groupTrips([sameStart, earlier, newer], today).inProgress).toEqual([newer, sameStart, earlier]);
  });

  it("includes both date boundaries and single-day trips in In progress", () => {
    const endingToday = trip("ends-today", "2026-12-01", today);
    const startingToday = trip("starts-today", today, "2026-12-09");
    const singleDay = trip("single-day", today, today);
    const endedYesterday = trip("yesterday", "2026-12-04", "2026-12-05");
    const startsTomorrow = trip("tomorrow", "2026-12-07", "2026-12-07");

    expect(groupTrips([startingToday, endedYesterday, startsTomorrow, endingToday, singleDay], today)).toEqual({
      inProgress: [singleDay, startingToday, endingToday],
      upcoming: [startsTomorrow],
      past: [endedYesterday],
    });
  });
});
