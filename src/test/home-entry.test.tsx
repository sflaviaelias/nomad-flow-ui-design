import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { createFakeSupabase } from "./fake-supabase";
const fake = createFakeSupabase();
vi.mock("@/integrations/supabase/client", () => ({
  SUPABASE_URL: "http://127.0.0.1:54321", AUTH_STORAGE_KEY: "fake-auth-key",
  supabase: new Proxy({}, { get: (_target, key) => fake.client[key] }), clearLocalAuth: () => fake.clear(),
}));
import App from "@/App";
beforeEach(() => { fake.reset(); localStorage.clear(); window.history.replaceState(null, "", "/"); });
it("shows the real Home to a first-time visitor without changing guest or auth storage", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: /Plan trips around the way you work/ });
  expect(window.location.pathname).toBe("/");
  expect(localStorage.getItem("onboarding_done")).toBeNull();
  expect(fake.client.auth.signOut).not.toHaveBeenCalled();
  await userEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Sign in" });
  expect(window.location.pathname).toBe("/auth/login");
});
it("keeps the existing optional onboarding route available", async () => {
  window.history.replaceState(null, "", "/onboarding");render(<App />);
  expect(await screen.findByRole("navigation", { name: "Introduction progress" })).toBeTruthy();
});

it("keeps all three itineraries and the final signup action available in Portuguese", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: "Plan trips around the way you work." });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "App language" }), "pt-BR");

  const main = within(screen.getByRole("main"));
  const trips = within(main.getByRole("region", { name: "Explorar viagens" }));
  expect(trips.getByRole("link", { name: "Bálcãs 2027" }).getAttribute("href")).toBe("/demo/balkans-2027");
  expect(trips.getByRole("link", { name: "Um mês em Lisboa" }).getAttribute("href")).toBe("/demo/one-month-in-lisbon");
  expect(trips.getByRole("link", { name: "México: trabalho e cultura" }).getAttribute("href")).toBe("/demo/mexico-work-and-culture");
  await userEvent.click(main.getByRole("link", { name: "Criar conta" }));
  await screen.findByRole("heading", { name: "Crie sua conta" });
  expect(window.location.pathname).toBe("/auth/signup");
});
