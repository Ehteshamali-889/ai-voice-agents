// @vitest-environment jsdom
import { DEFAULT_ROUTING } from "@voice/shared";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CallLogTable } from "@/components/CallLogTable";
import { CallPanel } from "@/components/CallPanel";
import { RuleEditor } from "@/components/RuleEditor";
import { TranscriptView } from "@/components/TranscriptView";

afterEach(cleanup);

describe("components", () => {
  it("saves edited keywords", async () => {
    const onSave = vi.fn(async () => {});
    render(<RuleEditor initial={DEFAULT_ROUTING} readOnly={false} onSave={onSave} />);
    fireEvent.change(screen.getAllByLabelText("Keywords")[0]!, { target: { value: "boss, chief" } });
    fireEvent.click(screen.getByText("Save rules"));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]).toMatchObject([{ rules: [{ keywords: ["boss", "chief"] }, {}, {}, {}] }]);
  });

  it("hides editing controls when read only", () => {
    render(<RuleEditor initial={DEFAULT_ROUTING} readOnly onSave={vi.fn()} />);
    expect(screen.queryByText("Save rules")).toBeNull();
  });

  it("shows call events and waiting state", () => {
    render(
      <CallLogTable calls={[{ callId: "call-1", events: [
        { callId: "call-1", type: "transfer.requested", at: "2026-12-29T10:00:00Z", data: { reason: "billing" } },
      ] }]} />,
    );
    expect(screen.getByText(/waiting for operator/)).toBeTruthy();
    expect(screen.getByText("reason: billing")).toBeTruthy();
  });

  it("renders the transcript and empty states", () => {
    render(<TranscriptView lines={[{ id: "1", speaker: "you", text: "hi" }]} />);
    expect(screen.getByText("hi")).toBeTruthy();
    render(<CallPanel />);
    expect(screen.getByText("Start call")).toBeTruthy();
  });
});
