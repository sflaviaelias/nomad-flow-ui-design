import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { createFakeSupabase } from "./fake-supabase";
const fake = createFakeSupabase();
vi.mock("@/integrations/supabase/client", () => ({
  SUPABASE_URL: "http://127.0.0.1:54321", AUTH_STORAGE_KEY: "fake-auth-key",
  supabase: new Proxy({}, { get: (_target, key) => fake.client[key] }), clearLocalAuth: () => fake.clear(),
}));
import App from "@/App";
import { languageKey } from "@/i18n/language";
import { createTrip } from "@/lib/trips";
import { safeAuthReturn } from "@/features/auth/return-path";
beforeEach(() => { fake.reset(); window.history.replaceState(null, "", "/"); });
async function login() {
  await userEvent.type(await screen.findByLabelText("Email"), "ana@example.test");
  await userEvent.type(screen.getByLabelText("Password", { exact: true }), "Senha!123");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}
async function fillSignup() {
  await userEvent.type(await screen.findByLabelText("Full name"), "Ana");
  await userEvent.type(screen.getByLabelText("Email"), "ana@example.test");
  await userEvent.type(screen.getByLabelText("Password", { exact: true }), "Senha!123");
  await userEvent.type(screen.getByLabelText("Confirm password"), "Senha!123");
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "1990-05-20" } });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Nationality" }), "BR");
  await userEvent.click(screen.getByRole("checkbox", { name: "Remote worker" }));
}
it("lets a first-time guest explore a fictional read-only trip and return without any account or trip mutation", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: "Plan trips around the way you work." });
  const explore = await screen.findByRole("link", { name: "Explore trips" });
  expect(explore.getAttribute("href")).toBe("#explore");
  expect(window.location.pathname).toBe("/");
  expect(localStorage.getItem("onboarding_done")).toBeNull();
  await userEvent.click(screen.getByRole("link", { name: "Balkans 2027" }));
  expect(window.location.pathname).toBe("/demo/balkans-2027");
  expect(screen.getByRole("article", { name: "Trip itinerary" })).toBeTruthy();
  expect(screen.getByText(/This itinerary is illustrative and read-only/)).toBeTruthy();
  expect(screen.getByText("Total budget")).toBeTruthy();
  expect(screen.getByText(/EUR\s+1,350\.00/)).toBeTruthy();
  expect(screen.getAllByText("May 3, 2027").every((date) => date.getAttribute("datetime") === "2027-05-03")).toBe(true);
  await userEvent.click(screen.getByRole("link", { name: "Sarajevo" }));
  expect(screen.getByRole("heading", { name: "Sarajevo" })).toBe(document.activeElement);
  expect(screen.getByRole("link", { name: "Sarajevo" }).getAttribute("aria-current")).toBe("page");
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: /Salvar|Editar|Excluir/ })).toBeNull();
  expect(fake.client.auth.signUp).not.toHaveBeenCalled();
  expect(fake.client.auth.signInWithPassword).not.toHaveBeenCalled();
  expect(fake.client.auth.signOut).not.toHaveBeenCalled();
  expect(fake.insert).not.toHaveBeenCalled(); expect(fake.update).not.toHaveBeenCalled(); expect(fake.remove).not.toHaveBeenCalled();
  expect(fake.queries.filter((query) => query.table === "trips")).toHaveLength(0);
  expect(fake.client.functions.invoke).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("link", { name: "Back to home" }));
  await screen.findByRole("heading", { name: /Plan trips around the way you work/ });
});
it("uses local cover photos and retains card navigation when an image fails", async () => {
  window.history.replaceState(null, "", "/demo");
  render(<App />);

  for (const [title, city] of [
    ["Balkans 2027", "belgrade"],
    ["One Month in Lisbon", "lisbon"],
    ["Mexico: Work and Culture", "mexico-city"],
  ]) {
    const card = await screen.findByRole("link", { name: title });
    expect(card.querySelector("img")?.getAttribute("src")).toBe(`/guest-destinations/${city}.webp`);
  }

  const card = screen.getByRole("link", { name: "Balkans 2027" });
  fireEvent.error(card.querySelector("img")!);
  expect(within(card).getByText("Photo unavailable")).toBeTruthy();
  await userEvent.click(card);
  expect(await screen.findByRole("img", { name: /Belgrade Fortress/ })).toBeTruthy();
});

it("updates the hero and credit on stop navigation and clears the previous image error", async () => {
  window.history.replaceState(null, "", "/demo/balkans-2027");
  render(<App />);

  fireEvent.error(await screen.findByRole("img", { name: /Belgrade Fortress/ }));
  expect(screen.getByText("Photo unavailable")).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: "Sarajevo" }));
  expect(screen.queryByText("Photo unavailable")).toBeNull();
  expect(screen.getByRole("img", { name: /Sarajevo homes/ }).getAttribute("src")).toBe("/guest-destinations/sarajevo.webp");
  expect(screen.getByRole("link", { name: /Miguel Alcântara/ }).getAttribute("href")).toContain("0UCy5LyTn38");
  await userEvent.click(screen.getByRole("link", { name: "Tirana" }));
  expect(screen.getByRole("img", { name: /Skanderbeg Square/ }).getAttribute("src")).toBe("/guest-destinations/tirana.webp");
  expect(screen.queryByRole("link", { name: /Miguel Alcântara/ })).toBeNull();
});

it.each([
  ["/demo/balkans-2027/tirana", "Tirana"],
  ["/demo/one-month-in-lisbon", "Lisbon"],
  ["/demo/mexico-work-and-culture/oaxaca", "Oaxaca"],
])("opens %s directly without onboarding", async (path, destination) => {
  window.history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("heading", { name: destination });
  expect(window.location.pathname).toBe(path);
  expect(localStorage.getItem("onboarding_done")).toBeNull();
  expect(fake.queries.filter((query) => query.table === "trips")).toHaveLength(0);
});

it.each(["/demo/unknown", "/demo/balkans-2027/oaxaca"])("offers collection recovery for %s", async (path) => {
  window.history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("heading", { name: "Trip not found" });
  await userEvent.click(screen.getByRole("link", { name: "Explore trips" }));
  for (const title of ["Balkans 2027", "One Month in Lisbon", "Mexico: Work and Culture"]) {
    expect(screen.getByRole("link", { name: title })).toBeTruthy();
  }
});

it("starts a blank personal trip after signing in from a demo", async () => {
  fake.register(); await fake.client.auth.signOut(); window.history.replaceState(null, "", "/demo/one-month-in-lisbon");render(<App />);
  expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe("/auth/signup");
  await userEvent.click(await screen.findByRole("link", { name: "Sign in" }));
  expect(window.location.pathname).toBe("/auth/login");
  await login();await screen.findByLabelText("Destination");
  expect(window.location.pathname).toBe("/trip/new");
  expect((screen.getByLabelText("Destination") as HTMLInputElement).value).toBe("");
  expect(fake.rows).toHaveLength(0);
});
it("keeps the demo separate when already authenticated and never signs out to explore", async () => {
  fake.register();await createTrip("user-1", { destination: "My real trip", start_date: "2030-01-01", end_date: "2030-01-15", budget: 100, currency: "BRL" }, "real-trip");
  const before = fake.queries.length;
  window.history.replaceState(null, "", "/auth/access");render(<App />);
  await screen.findByRole("link", { name: "Continue to my account" });
  await userEvent.click(await screen.findByRole("link", { name: "Explore trips" }));
  await screen.findByRole("heading", { name: "Explore trips" });
  expect(fake.client.auth.signOut).not.toHaveBeenCalled();
  expect(fake.rows).toHaveLength(1);expect(fake.rows[0].destination).toBe("My real trip");
  expect(fake.queries.slice(before).filter((query) => query.table === "trips")).toHaveLength(0);
  await userEvent.click(screen.getByRole("link", { name: "Back to home" }));
  await screen.findByRole("heading", { name: "My real trip" });
  expect(screen.queryByRole("article", { name: "Trip itinerary" })).toBeNull();
});
it("offers only two optional introduction steps, supports skip, and leaves returning Home visitors alone", async () => {
  window.history.replaceState(null, "", "/onboarding");const view = render(<App />);
  await screen.findByText("1 of 2");
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("2 of 2");
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Browse in Explore mode" })));
  await userEvent.click(screen.getByRole("button", { name: "Skip introduction" }));
  await screen.findByRole("heading", { name: /Plan trips around the way you work/ });
  expect(localStorage.getItem("onboarding_done")).toBe("1");
  view.unmount();render(<App />);
  await screen.findByRole("heading", { name: /Plan trips around the way you work/ });
  expect(screen.queryByRole("navigation", { name: "Introduction progress" })).toBeNull();
});
it("finishes the introduction in the demo without registration", async () => {
  window.history.replaceState(null, "", "/onboarding");render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: "Continue" }));
  await userEvent.click(screen.getByRole("button", { name: "Explore trips" }));
  await screen.findByRole("heading", { name: "Explore trips" });
  expect(fake.client.auth.signUp).not.toHaveBeenCalled();
});
it("preserves input and focuses understandable login errors, then allows retry", async () => {
  fake.register();await fake.client.auth.signOut();
  fake.client.auth.signInWithPassword.mockRejectedValueOnce(new Error("private-provider-message"));
  window.history.replaceState(null, "", "/auth/login");render(<App />);await login();
  const error = await screen.findByRole("alert");expect(error.textContent).toContain("We couldn’t connect");
  expect(error.textContent).not.toContain("private-provider-message");
  expect(document.activeElement).toBe(error);
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("ana@example.test");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "My trips" });
});
it("shows English validation feedback without submitting incomplete account forms", async () => {
  window.history.replaceState(null, "", "/auth/login");
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: "Sign in" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Enter a valid email address.");
  expect(fake.client.auth.signInWithPassword).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole("link", { name: "Create an account" }));
  await userEvent.click(await screen.findByRole("button", { name: "Create account" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Enter your full name.");
  expect(screen.getByRole("option", { name: /Brazil/ }).getAttribute("value")).toBe("BR");
  expect(fake.client.auth.signUp).not.toHaveBeenCalled();
});

it("locks repeated login submissions and exposes pending feedback", async () => {
  let release: (value: unknown) => void;
  fake.client.auth.signInWithPassword.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
  window.history.replaceState(null, "", "/auth/login");render(<App />);
  await userEvent.type(await screen.findByLabelText("Email"), "ana@example.test");
  await userEvent.type(screen.getByLabelText("Password", { exact: true }), "Senha!123");
  const form = screen.getByRole("button", { name: "Sign in" }).closest("form");
  fireEvent.submit(form);fireEvent.submit(form);
  await waitFor(() => expect(fake.client.auth.signInWithPassword).toHaveBeenCalledOnce());
  expect(form.getAttribute("aria-busy")).toBe("true");
  expect(form.querySelector("fieldset").disabled).toBe(true);
  await act(async () => release({ error: { code: "invalid_credentials" } }));
  await screen.findByRole("alert");expect(form.querySelector("fieldset").disabled).toBe(false);
});
it("retains protected-route intent through signup, neutral confirmation feedback, and subsequent login", async () => {
  window.history.replaceState(null, "", "/trip/new");render(<App />);
  await userEvent.click(await screen.findByRole("link", { name: "Create an account" }));
  await fillSignup();await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  await screen.findByRole("heading", { name: "Check your email" });
  expect(screen.getByRole("status").textContent).toContain("If this address can be registered");
  expect(fake.client.auth.signUp.mock.calls[0][0]).toMatchObject({ options: { emailRedirectTo: `${window.location.origin}/auth/confirm`, data: { name: "Ana", country: "BR", birthdate: "1990-05-20", travel_profiles: ["Trabalhador Remoto"] } } });
  fake.confirm("ana@example.test");
  await userEvent.click(screen.getByRole("link", { name: "Sign in after confirming" }));await login();
  await screen.findByLabelText("Destination");expect(window.location.pathname).toBe("/trip/new");
});
it("reports signup network failures without losing the entered profile or creating a trip", async () => {
  fake.client.auth.signUp.mockRejectedValueOnce(new Error("offline"));
  window.history.replaceState(null, "", "/auth/signup");render(<App />);await fillSignup();
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect((await screen.findByRole("alert")).textContent).toContain("We couldn’t create your account");
  expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe("Ana");
  expect(fake.rows).toHaveLength(0);expect(fake.insert).not.toHaveBeenCalled();
});
it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/trip/new?token=private", "/auth/login", "/trip/%2f%2fevil", "/trip/summary"])("rejects an unsafe or unsupported return path: %s", (pathname) => {
  expect(safeAuthReturn({ from: { pathname } })).toBe("/trips");
});
it.each(["/trip/new", "/trip/real-trip", "/profile/edit", "/settings"])("preserves a known internal return path: %s", (pathname) => {
  expect(safeAuthReturn({ from: { pathname, search: "?token=private", hash: "#private" } })).toBe(pathname);
});

it("does not redirect away from the demo when a login started on another screen finishes late", async () => {
  fake.register();await fake.client.auth.signOut();
  const signIn = fake.client.auth.signInWithPassword.getMockImplementation();
  let release: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  fake.client.auth.signInWithPassword.mockImplementationOnce(async (credentials) => { await gate; return signIn(credentials); });
  window.history.replaceState(null, "", "/auth/login");render(<App />);await login();
  await userEvent.click(screen.getByRole("link", { name: "Explore trips" }));
  await screen.findByRole("heading", { name: "Explore trips" });
  await act(async () => release());
  expect(window.location.pathname).toBe("/demo");
  await userEvent.click(screen.getByRole("link", { name: "Mexico: Work and Culture" }));
  await screen.findByText("Start with a blank itinerary.");
  expect(fake.rows).toHaveLength(0);
});


it("switches a guest itinerary and validation to Portuguese without leaving the current route", async () => {
  window.history.replaceState(null, "", "/demo/balkans-2027/sarajevo");
  const view = render(<App />);
  await screen.findByRole("heading", { name: "Sarajevo" });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "App language" }), "pt-BR");
  await screen.findByRole("heading", { name: "Bálcãs 2027" });
  expect(screen.getByText("9 de maio de 2027").getAttribute("datetime")).toBe("2027-05-09");
  expect(screen.getByText(/1\.350,00/)).toBeTruthy();
  expect(document.documentElement.lang).toBe("pt-BR");
  expect(window.location.pathname).toBe("/demo/balkans-2027/sarajevo");
  expect(fake.queries.filter(({ table }) => table === "trips")).toHaveLength(0);
  expect(localStorage.getItem(languageKey())).toBe("pt-BR");

  view.unmount();
  render(<App />);
  await userEvent.click(await screen.findByRole("link", { name: "Entrar" }));
  const email = await screen.findByLabelText("E-mail");
  await userEvent.type(email, "incomplete");
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Informe um e-mail válido.");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Idioma do aplicativo" }), "en-US");
  expect((await screen.findByRole("alert")).textContent).toBe("Enter a valid email address.");
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("incomplete");
  expect(fake.client.auth.signInWithPassword).not.toHaveBeenCalled();
});

it("syncs settings to the signed-in profile and isolates account and guest choices", async () => {
  fake.register();
  fake.profilePreferences.set("user-1", { language: "pt-BR", location_enabled: true });
  window.history.replaceState(null, "", "/settings");
  render(<App />);
  await screen.findByRole("heading", { name: "Configurações" });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Idioma do aplicativo" }), "en-US");
  await waitFor(() => expect(fake.profilePreferences.get("user-1")).toEqual({ language: "en-US", location_enabled: true }));
  expect(await screen.findByRole("heading", { name: "Settings" })).toBeTruthy();

  await act(async () => { fake.profilePreferences.set("user-2", { language: "pt-BR" }); fake.switchUser(); });
  await screen.findByRole("heading", { name: "Configurações" });
  expect(localStorage.getItem(languageKey("user-1"))).toBe("en-US");
  expect(localStorage.getItem(languageKey("user-2"))).toBe("pt-BR");
  expect(localStorage.getItem(languageKey())).toBeNull();
  await act(async () => { await fake.client.auth.signOut(); });
  await screen.findByRole("heading", { name: "Welcome to Go Nomad" });
  expect(document.documentElement.lang).toBe("en-US");
});

it("keeps a failed profile sync on this device across reload and supports retry", async () => {
  fake.register();
  fake.profilePreferences.set("user-1", { language: "en-US" });
  fake.failPreferences();
  window.history.replaceState(null, "", "/settings");
  const view = render(<App />);
  await userEvent.selectOptions(await screen.findByRole("combobox", { name: "App language" }), "pt-BR");
  await screen.findByText(/Não foi possível sincronizar com a conta/);
  view.unmount();

  render(<App />);
  await screen.findByRole("heading", { name: "Configurações" });
  expect(fake.profilePreferences.get("user-1")).toEqual({ language: "en-US" });
  fake.failPreferences(false);
  await userEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));
  await waitFor(() => expect(fake.profilePreferences.get("user-1")).toEqual({ language: "pt-BR" }));
  await waitFor(() => expect(screen.queryByText(/Não foi possível sincronizar com a conta/)).toBeNull());
});

it("localizes authenticated validation in place and leaves the user's trip draft intact", async () => {
  fake.register();
  window.history.replaceState(null, "", "/trip/new");
  render(<App />);
  await userEvent.type(await screen.findByLabelText("Destination"), "Porto");
  await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Enter a valid start date.");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "App language" }), "pt-BR");
  expect((await screen.findByRole("alert")).textContent).toBe("Informe uma data de início válida.");
  expect((screen.getByLabelText("Destino") as HTMLInputElement).value).toBe("Porto");
  expect(window.location.pathname).toBe("/trip/new");
  expect(fake.rows).toHaveLength(0);
});
