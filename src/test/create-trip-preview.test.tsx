import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "@/App";
import { DestinationSearchError, searchDestinations } from "@/lib/destination-search";
import { readTripDraft, writeTripDraft } from "@/lib/trip-form-draft";
import { createFakeSupabase } from "./fake-supabase";
import type { DestinationOption } from "../../supabase/functions/_shared/destination";

const fake = createFakeSupabase();
vi.mock("@/integrations/supabase/client", () => ({
  SUPABASE_URL: "http://127.0.0.1:54321", AUTH_STORAGE_KEY: "fake-auth-key",
  supabase: new Proxy({}, { get: (_target, key) => fake.client[key] }),
  clearLocalAuth: () => fake.clear(),
}));
vi.mock("@/lib/destination-search", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/destination-search")>(),
  searchDestinations: vi.fn(),
}));
vi.mock("@/pages/Index", () => ({ default: () => <h1>Home</h1> }));

const search = vi.mocked(searchDestinations);
const lisbon: DestinationOption = {
  provider: "geonames", providerId: "2267057", name: "Lisbon", type: "city",
  countryName: "Portugal", countryCode: "PT", label: "Lisbon, Portugal",
};
const kazakhstan: DestinationOption = {
  provider: "geonames", providerId: "1522867", name: "Kazakhstan", type: "country",
  countryName: "Cazaquistão", countryCode: "KZ", label: "Cazaquistão",
};

beforeEach(() => {
  vi.stubEnv("VITE_DESTINATION_PREVIEW_ENABLED", "true");
  fake.reset();
  fake.register();
  search.mockReset();
  window.history.replaceState(null, "", "/trip/new");
});
afterEach(() => vi.unstubAllEnvs());

it.each([undefined, "false"])("uses the redesigned form and saves manual destinations when autocomplete is %s", async (flag) => {
  vi.stubEnv("VITE_DESTINATION_PREVIEW_ENABLED", flag);
  const user = userEvent.setup();
  const view = render(<App />);
  expect(await screen.findByRole("heading", { name: "Where to next?" })).toBeTruthy();
  const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Destination" });
  const submit = screen.getByRole("button", { name: "Create trip" });
  const summary = screen.getByRole("complementary", { name: "Destination preview" });
  expect(within(summary).getByText("Enter a destination to see it here.")).toBeTruthy();
  await user.click(submit);
  expect(document.activeElement).toBe(field);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(fake.insert).not.toHaveBeenCalled();

  await user.type(field, "Fortaleza, Brasil");
  expect(within(summary).getByText("Fortaleza, Brasil")).toBeTruthy();
  expect(screen.queryByRole("combobox", { name: "Destination" })).toBeNull();
  expect(screen.queryByRole("link", { name: "GeoNames" })).toBeNull();
  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2030-05-10" } });
  fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2030-05-11" } });
  await user.type(screen.getByRole("spinbutton"), "150");
  view.unmount();

  render(<App />);
  expect((await screen.findByRole<HTMLInputElement>("textbox", { name: "Destination" })).value).toBe("Fortaleza, Brasil");
  await user.click(screen.getByRole("button", { name: "Create trip" }));
  await screen.findByRole("heading", { name: "Fortaleza, Brasil" });
  expect(fake.insert).toHaveBeenCalledTimes(1);
  expect(fake.rows[0]).toMatchObject({ destination: "Fortaleza, Brasil", budget: 150, currency: "BRL" });
  expect(search).not.toHaveBeenCalled();
});

it("requires a real selection, allows keyboard selection, restores its ID from draft and saves BRL text", async () => {
  search.mockResolvedValue([lisbon]);
  const user = userEvent.setup();
  const view = render(<App />);
  const field = await screen.findByRole("combobox", { name: "Destination" });
  await user.type(field, "Lis");
  const option = await screen.findByRole("option", { name: "Lisbon, Portugal · City" });
  expect(search).toHaveBeenCalledTimes(1);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Create trip" }));
  expect(await screen.findByText("Choose a country or city from the search results.")).toBeTruthy();
  expect(fake.insert).not.toHaveBeenCalled();
  await user.keyboard("{ArrowDown}");
  expect(field.getAttribute("aria-activedescendant")).toBe(option.id);
  await user.keyboard("{Enter}");
  const summary = screen.getByRole("complementary", { name: "Selected destination" });
  expect(within(summary).getByText("Lisbon, Portugal")).toBeTruthy();
  const image = within(summary).getByRole("img");
  expect(image.getAttribute("src")).toBe("/guest-destinations/lisbon.webp");
  fireEvent.error(image);
  expect(within(summary).getByText("Destination photo unavailable")).toBeTruthy();
  expect(readTripDraft("user-1").selectedDestination?.providerId).toBe("2267057");

  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2030-05-10" } });
  fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2030-05-09" } });
  await user.click(screen.getByRole("button", { name: "Create trip" }));
  expect(screen.getByLabelText(/End date/).getAttribute("aria-invalid")).toBe("true");
  expect(fake.insert).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/End date/), { target: { value: "2030-05-10" } });
  await user.type(screen.getByRole("spinbutton"), "2500");

  view.unmount();
  render(<App />);
  expect((await screen.findByRole<HTMLInputElement>("combobox", { name: "Destination" })).value).toBe("Lisbon, Portugal");
  await user.dblClick(screen.getByRole("button", { name: "Create trip" }));
  await screen.findByRole("heading", { name: "Lisbon, Portugal" });
  expect(fake.insert).toHaveBeenCalledTimes(1);
  expect(fake.rows[0]).toMatchObject({ destination: "Lisbon, Portugal", budget: 2500, currency: "BRL" });
  expect(readTripDraft("user-1").selectedDestination).toBeUndefined();
  await user.click(screen.getByRole("button", { name: "Edit trip" }));
  expect(screen.queryByRole("combobox", { name: "Destination" })).toBeNull();
  expect((screen.getByLabelText<HTMLInputElement>("Destination")).value).toBe("Lisbon, Portugal");
});

it("localizes search, discards stale responses, invalidates a changed selection, and handles retries", async () => {
  let completeFirst: (rows: DestinationOption[]) => void;
  search.mockImplementationOnce(() => new Promise((resolve) => { completeFirst = resolve; }))
    .mockRejectedValueOnce(new Error("Service unavailable"))
    .mockResolvedValueOnce([kazakhstan])
    .mockResolvedValueOnce([]);
  const user = userEvent.setup();
  render(<App />);
  await user.selectOptions(await screen.findByRole("combobox", { name: "App language" }), "pt-BR");
  const field = await screen.findByRole("combobox", { name: "Destino" });
  await user.type(field, "Lis");
  await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
  expect(screen.getByText("Buscando destinos…")).toBeTruthy();
  await user.clear(field);
  await user.type(field, "Caza");
  expect(await screen.findByText("A busca de destinos está indisponível. Tente novamente.")).toBeTruthy();
  expect(search.mock.calls[0][2].aborted).toBe(true);
  await act(async () => { completeFirst([lisbon]); });
  expect(screen.queryByRole("option", { name: /Lisbon/ })).toBeNull();
  expect(search.mock.calls[1].slice(0, 2)).toEqual(["Caza", "pt"]);
  await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
  await user.click(await screen.findByRole("option", { name: "Cazaquistão · País" }));
  expect(readTripDraft("user-1").selectedDestination?.providerId).toBe("1522867");

  await user.clear(field);
  await user.type(field, "Ast");
  expect(await screen.findByText("Nenhum destino encontrado. Tente outra grafia ou inclua o país.")).toBeTruthy();
  expect(readTripDraft("user-1").selectedDestination).toBeUndefined();
});

it("restores legacy draft fields and disables retry during provider cooldown", async () => {
  writeTripDraft("user-1", { destination: "Paris", start: "2030-05-10", end: "2030-05-11", budget: "150" });
  search.mockRejectedValueOnce(new DestinationSearchError(429, 10));
  const user = userEvent.setup();
  render(<App />);
  const field = await screen.findByRole<HTMLInputElement>("combobox", { name: "Destination" });
  expect(field.value).toBe("Paris");
  expect((screen.getByRole<HTMLInputElement>("spinbutton")).value).toBe("150");
  await user.click(field);
  expect(await screen.findByText("Too many searches. Please wait before trying again.")).toBeTruthy();
  const retry = screen.getByRole<HTMLButtonElement>("button", { name: "Try again" });
  expect(retry.disabled).toBe(true);
  await user.click(retry);
  expect(search).toHaveBeenCalledTimes(1);
});

it.each([true, false])("checks controlled access before choosing the form (allowed=%s)", async (allowed) => {
  const config = await import("../../supabase/functions/_shared/destination");
  const origin = vi.spyOn(config, "CONTROLLED_TRIP_ORIGIN", "get").mockReturnValue(window.location.origin);
  try {
    vi.stubEnv("VITE_DESTINATION_PREVIEW_ENABLED", "false");
    if (allowed) search.mockResolvedValue([]);
    else search.mockRejectedValue(new DestinationSearchError(403, 0));
    render(<App />);
    expect(await screen.findByRole(allowed ? "combobox" : "textbox", { name: "Destination" })).toBeTruthy();
    expect(search).toHaveBeenCalledWith("", "en", expect.any(AbortSignal));
  } finally {
    origin.mockRestore();
  }
});

it("shows a nearby city photo and removes it when the selection is cleared", async () => {
  const paris: DestinationOption = { ...lisbon, providerId: "2988507", name: "Paris", label: "Paris, France",
    countryCode: "FR", countryName: "France", coordinates: { lat: 48.85, lng: 2.35 } };
  search.mockResolvedValue([paris]);
  const page = (lat: number, name: string) => ({ coordinates: [{ lat, lon: 2.35 }],
    pageimage: name, thumbnail: { source: "https://upload.wikimedia.org/" + name } });
  const fetchPhoto = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({
    query: { pages: [page(33, "wrong.jpg"), page(48.86, "paris.jpg")] },
  }));
  try {
    const user = userEvent.setup();
    render(<App />);
    const field = await screen.findByRole("combobox", { name: "Destination" });
    await user.type(field, "Par");
    await user.click(await screen.findByRole("option", { name: "Paris, France · City" }));
    const summary = screen.getByRole("complementary", { name: "Selected destination" });
    const photo = await within(summary).findByRole("img");
    expect(photo.getAttribute("src")).toBe("https://upload.wikimedia.org/paris.jpg");
    fireEvent.load(photo);
    expect(within(summary).getByRole("link").getAttribute("href")).toContain("File:paris.jpg");
    await user.clear(field);
    expect(screen.queryByRole("img", { name: /Paris/ })).toBeNull();
  } finally {
    fetchPhoto.mockRestore();
  }
});
