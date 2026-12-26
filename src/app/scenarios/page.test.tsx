// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CostBreakdown, SavedScenario } from "@/lib/types";
import ScenariosPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a"> & { children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const costs: CostBreakdown[] = [
  "On-demand IaaS",
  "Reserved IaaS",
  "PaaS",
  "SaaS",
  "On-premise",
].map((option) => ({
  option: option as CostBreakdown["option"],
  compute: 100,
  storage: 10,
  transfer: 20,
  total: 130,
  formula: "Test",
  assumption: "Test",
}));

const scenarios: SavedScenario[] = ["Scenario Alpha", "Scenario Beta"].map((name, index) => ({
  id: `scenario-${index}`,
  name,
  workload: {
    name,
    users: 50 + index,
    traffic: Array(24).fill(10 + index),
    storageGB: 10,
    transferGB: 20,
    osControl: false,
    campusOnly: false,
    trafficTemplate: "Uniform Traffic",
  },
  recommendation: {
    serviceModel: "PaaS",
    deploymentModel: "Public Cloud",
    reasons: ["Test recommendation.", "Public cloud default."],
  },
  costs,
  elasticity: {
    hourly: [],
    fixedInstances: 1,
    wastePercentage: 25,
    moneySaved: 100,
    slaBreachHours: [],
    autoscalingCost24h: 100,
    fixedCost24h: 200,
  },
  createdAt: "2026-01-01T00:00:00.000Z",
}));

function listResponse(): Response {
  return new Response(JSON.stringify({ scenarios }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function setupDialogMocks() {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
}

beforeEach(() => {
  setupDialogMocks();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("saved scenario deletion", () => {
  it("lets a user cancel confirmation without making a delete request", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(listResponse());
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ScenariosPage />);

    await screen.findByRole("heading", { name: "Scenario Alpha" });
    await user.click(screen.getByRole("button", { name: "Delete Scenario Alpha" }));
    expect(screen.getByRole("dialog").hasAttribute("open")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Scenario Alpha" })).not.toBeNull();
  });

  it("removes an owned scenario and clears its comparison selection after success", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(listResponse())
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ScenariosPage />);

    await screen.findByRole("heading", { name: "Scenario Alpha" });
    await user.selectOptions(screen.getByLabelText("Scenario A"), "scenario-0");
    await user.selectOptions(screen.getByLabelText("Scenario B"), "scenario-1");
    expect(screen.getByRole("table")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Delete Scenario Alpha" }));
    await user.click(screen.getByRole("button", { name: "Delete permanently" }));

    await waitFor(() => expect(screen.queryByRole("heading", { name: "Scenario Alpha" })).toBeNull());
    expect((screen.getByLabelText("Scenario A") as HTMLSelectElement).value).toBe("");
    expect(screen.queryByRole("table")).toBeNull();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/scenarios/scenario-0", {
      method: "DELETE",
      credentials: "same-origin",
    });
  });

  it("keeps the scenario and displays an error when the delete request fails", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(listResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Could not delete the scenario." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ScenariosPage />);

    await screen.findByRole("heading", { name: "Scenario Alpha" });
    await user.click(screen.getByRole("button", { name: "Delete Scenario Alpha" }));
    await user.click(screen.getByRole("button", { name: "Delete permanently" }));

    expect(await screen.findByRole("alert")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Scenario Alpha" })).not.toBeNull();
    expect(screen.getByRole("dialog").hasAttribute("open")).toBe(true);
  });
});
