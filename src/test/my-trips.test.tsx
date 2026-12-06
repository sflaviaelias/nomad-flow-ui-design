import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import App from "@/App";
import { createTrip, localDateKey } from "@/lib/trips";
import { createFakeSupabase } from "./fake-supabase";

const fake = createFakeSupabase();

vi.mock("@/integrations/supabase/client", () => ({
  SUPABASE_URL: "http://127.0.0.1:54321",
  AUTH_STORAGE_KEY: "fake-auth-key",
  supabase: new Proxy({}, { get: (_target, key) => fake.client[key] }),
  clearLocalAuth: () => fake.clear(),
}));
vi.mock("@/pages/Index", () => ({ default: () => <h1>Home</h1> }));

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

it("shows ordered trip sections and highlights the first active and upcoming trip in both languages", async () => {
  fake.reset();
  fake.register();
  window.history.replaceState(null, "", "/trips");

  const fixtures = [
    { id: "later", destination: "Lisbon", start: 10, end: 12 },
    { id: "past", destination: "Tokyo", start: -7, end: -3 },
    { id: "next", destination: "Recife", start: 2, end: 4 },
    { id: "earlier", destination: "Manaus", start: -4, end: 1 },
    { id: "active", destination: "Salvador", start: 0, end: 0 },
  ];
  for (const { id, destination, start, end } of fixtures) {
    await createTrip("user-1", {
      destination, start_date: dateOffset(start), end_date: dateOffset(end), budget: null, currency: "BRL",
    }, id);
  }

  render(<App />);
  const active = await screen.findByRole("region", { name: "In progress" });
  const upcoming = screen.getByRole("region", { name: "Upcoming" });
  const past = screen.getByRole("region", { name: "Past" });
  expect(within(screen.getByRole("main")).getAllByRole("region")).toEqual([active, upcoming, past]);
  expect(within(active).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["Salvador", "Manaus"]);
  expect(within(upcoming).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["Recife", "Lisbon"]);
  const pastCard = within(past).getByRole("article");
  expect(within(pastCard).getByRole("heading", { name: "Tokyo" })).toBeTruthy();
  expect(within(pastCard).getByText("Past")).toBeTruthy();
  expect(within(within(active).getAllByRole("article")[0]).getByText("Active trip")).toBeTruthy();
  expect(within(within(upcoming).getAllByRole("article")[0]).getByText("Next trip")).toBeTruthy();

  await userEvent.selectOptions(screen.getByRole("combobox"), "pt-BR");
  expect(await screen.findByRole("region", { name: "Em andamento" })).toBe(active);
  expect(screen.getByRole("region", { name: "Próximas" })).toBe(upcoming);
  expect(screen.getByRole("region", { name: "Anteriores" })).toBe(past);
  expect(within(pastCard).getByText("Anterior")).toBeTruthy();
  expect(within(pastCard).getByRole("link", { name: "Ver viagem para Tokyo" })).toBeTruthy();
  expect(within(active).getByText("Viagem ativa")).toBeTruthy();
  expect(within(upcoming).getByText("Próxima viagem")).toBeTruthy();
});

it("offers one detail link and restores keyboard focus after header Back and browser Back", async () => {
  fake.reset();
  fake.register();
  window.history.replaceState(null, "", "/trips");
  for (const [id, destination] of [["first", "Recife"], ["second", "Salvador"]]) {
    await createTrip("user-1", {
      destination, start_date: dateOffset(2), end_date: dateOffset(4), budget: null, currency: "BRL",
    }, id);
  }

  const user = userEvent.setup();
  render(<App />);
  const linkName = "View trip to Salvador";
  const link = await screen.findByRole("link", { name: linkName });
  expect(within(link.closest("article")!).getAllByRole("link")).toEqual([link]);
  expect(link.textContent).toContain("View trip");

  link.focus();
  await user.keyboard("{Enter}");
  const heading = await screen.findByRole("heading", { level: 1, name: "Trip details" });
  expect(document.activeElement).toBe(heading);
  expect(heading.tabIndex).toBe(-1);

  const back = screen.getByRole("button", { name: "Back to My trips" });
  back.focus();
  await user.keyboard("{Enter}");
  const restoredLink = await screen.findByRole("link", { name: linkName });
  await waitFor(() => expect(document.activeElement).toBe(restoredLink));

  await user.keyboard("{Enter}");
  await screen.findByRole("heading", { level: 1, name: "Trip details" });
  act(() => window.history.back());
  const browserRestoredLink = await screen.findByRole("link", { name: linkName });
  await waitFor(() => expect(document.activeElement).toBe(browserRestoredLink));
});
