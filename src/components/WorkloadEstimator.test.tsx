// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorkloadEstimator from "./WorkloadEstimator";
import { estimateWorkload } from "@/lib/calculations";
import type { WorkloadInput } from "@/lib/types";

const routerMocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a"> & { children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

function validWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    name: "Test workload",
    users: 800,
    traffic: Array(24).fill(10),
    storageGB: 10,
    transferGB: 20,
    osControl: false,
    campusOnly: false,
    trafficTemplate: "Uniform Traffic",
    ...overrides,
  };
}

function mockEstimateFetch() {
  const result = estimateWorkload(validWorkload());
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify(result), { status: 200, headers: { "Content-Type": "application/json" } })
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function renderEstimator() {
  const user = userEvent.setup();
  render(<WorkloadEstimator />);
  await screen.findByRole("spinbutton", { name: /number of users/i });
  return user;
}

beforeEach(() => {
  window.sessionStorage.clear();
  routerMocks.push.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("workload numeric draft inputs", () => {
  it("keeps fields empty while editing, accepts replacement, select-all, zero, and decimals", async () => {
    const user = await renderEstimator();
    const users = screen.getByRole("spinbutton", { name: /number of users/i });
    const storage = screen.getByRole("spinbutton", { name: /storage/i });
    const transfer = screen.getByRole("spinbutton", { name: /monthly outbound data transfer/i });
    const hour = screen.getByRole("spinbutton", { name: /00:00 traffic/i });

    await user.clear(users);
    expect((users as HTMLInputElement).value).toBe("");
    await user.type(users, "100");
    expect((users as HTMLInputElement).valueAsNumber).toBe(100);
    await user.clear(users);
    await user.type(users, "200");
    expect((users as HTMLInputElement).valueAsNumber).toBe(200);
    await user.clear(users);
    await user.type(users, "50");
    expect((users as HTMLInputElement).valueAsNumber).toBe(50);

    await user.clear(storage);
    expect((storage as HTMLInputElement).value).toBe("");
    await user.type(storage, "0.5");
    expect((storage as HTMLInputElement).valueAsNumber).toBe(0.5);
    await user.clear(transfer);
    await user.type(transfer, "0");
    expect((transfer as HTMLInputElement).valueAsNumber).toBe(0);
    await user.clear(hour);
    await user.type(hour, "0");
    expect((hour as HTMLInputElement).valueAsNumber).toBe(0);
  });

  it("blocks Calculate and Save while a numeric or hourly field is blank", async () => {
    const fetchMock = mockEstimateFetch();
    const user = await renderEstimator();
    const users = screen.getByRole("spinbutton", { name: /number of users/i });
    await user.clear(users);
    await user.click(screen.getByRole("button", { name: /calculate and view results/i }));
    expect(await screen.findAllByText("Enter a user count.")).not.toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();

    const hour = screen.getByRole("spinbutton", { name: /01:00 traffic/i });
    await user.clear(hour);
    await user.click(screen.getByRole("button", { name: "Save scenario" }));
    expect(await screen.findAllByText(/enter a valid, non-negative rps value for 01:00/i)).not.toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("updates traffic templates and preview, then calculates and saves the edited draft", async () => {
    const fetchMock = mockEstimateFetch();
    const user = await renderEstimator();
    await user.click(screen.getByRole("button", { name: /food delivery/i }));
    const eveningPeak = screen.getByRole("spinbutton", { name: /19:00 traffic/i });
    expect((eveningPeak as HTMLInputElement).valueAsNumber).toBe(420);

    await user.clear(eveningPeak);
    await user.type(eveningPeak, "500.5");
    expect(screen.getByRole("img", { name: /peak traffic 500.5 requests per second/i })).not.toBeNull();
    await user.click(screen.getByRole("button", { name: /calculate and view results/i }));
    await waitFor(() => expect(routerMocks.push).toHaveBeenCalledWith("/results"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const estimateBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as WorkloadInput;
    expect(estimateBody.traffic[19]).toBe(500.5);

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: "scenario-id" }), { status: 201 }));
    await user.click(screen.getByRole("button", { name: "Save scenario" }));
    expect(await screen.findByText(/Scenario saved\. Share this link:/)).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const saveBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body)) as { workload: WorkloadInput };
    expect(saveBody.workload.traffic[19]).toBe(500.5);
  });
});
