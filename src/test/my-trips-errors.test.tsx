import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import TripNavigationLayout from "@/components/TripNavigationLayout";
import { NavigationHistoryProvider } from "@/contexts/NavigationHistoryContext";
import { listTrips, type Trip } from "@/lib/trips";
import NextTripsPage from "@/pages/NextTripsPage";

vi.mock("@/hooks/useSupabaseAuth", () => ({
  useSupabaseAuth: () => ({ user: { id: "traveler" }, loading: false }),
}));
vi.mock("@/lib/trips", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/trips")>(),
  listTrips: vi.fn(),
}));

const fetchTrips = vi.mocked(listTrips);
const queryKey = ["trips", "traveler"];
const trips = [{
  id: "lisbon",
  destination: "Lisbon",
  start_date: "2030-01-01",
  end_date: "2030-01-07",
  budget: null,
  currency: "BRL",
}] as Trip[];

function renderList() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/trips"]}>
        <NavigationHistoryProvider>
          <Routes>
            <Route element={<TripNavigationLayout />}>
              <Route path="/trips" element={<NextTripsPage />} />
            </Route>
          </Routes>
        </NavigationHistoryProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => fetchTrips.mockReset());

it("keeps cached cards available through a background failure and prevents duplicate retries", async () => {
  fetchTrips.mockResolvedValueOnce(trips);
  const client = renderList();
  const cardLink = await screen.findByRole("link", { name: "View trip to Lisbon" });

  fetchTrips.mockRejectedValueOnce(new Error("Network unavailable"));
  await act(() => client.invalidateQueries({ queryKey }));
  expect((await screen.findByText("We couldn’t refresh your trips. Showing your last saved list.")).getAttribute("role")).toBe("status");
  expect(screen.getByRole("link", { name: "View trip to Lisbon" })).toBe(cardLink);

  let finishRetry: (rows: Trip[]) => void;
  fetchTrips.mockImplementationOnce(() => new Promise((resolve) => { finishRetry = resolve; }));
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Try again" }));
  const pending = await screen.findByRole<HTMLButtonElement>("button", { name: "Retrying…" });
  expect(pending.disabled).toBe(true);
  await user.click(pending);
  expect(fetchTrips).toHaveBeenCalledTimes(3);
  expect(screen.getByRole("link", { name: "View trip to Lisbon" })).toBe(cardLink);

  await act(async () => { finishRetry(trips); });
  await waitFor(() => expect(screen.queryByText(/couldn’t refresh/)).toBeNull());
  expect(screen.getByRole("link", { name: "View trip to Lisbon" })).toBe(cardLink);
});

it("announces an initial error and keeps the retry control visible and disabled until recovery", async () => {
  fetchTrips.mockRejectedValueOnce(new Error("Network unavailable"));
  renderList();
  expect((await screen.findByRole("alert")).textContent).toContain("We couldn’t load your trips.");
  expect(screen.queryByText("You haven’t saved any trips yet.")).toBeNull();

  let finishRetry: (rows: Trip[]) => void;
  fetchTrips.mockImplementationOnce(() => new Promise((resolve) => { finishRetry = resolve; }));
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Retrying…" })).disabled).toBe(true);
  await act(async () => { finishRetry(trips); });
  expect(await screen.findByRole("link", { name: "View trip to Lisbon" })).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});
