import { describe, expect, it } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import { StatusBadge, DemoBadge } from "../../apps/web/components/StatusBadge";

describe("SVARAFLOW Frontend Components", () => {
  it("renders StatusBadge with normal status", () => {
    render(<StatusBadge value="NORMAL" />);
    expect(screen.getByText("NORMAL")).toBeDefined();
  });

  it("renders StatusBadge with significant deviation", () => {
    render(<StatusBadge value="SIGNIFICANT_DEVIATION" />);
    expect(screen.getByText("SIGNIFICANT DEVIATION")).toBeDefined();
  });

  it("renders StatusBadge with unknown fallback when null", () => {
    render(<StatusBadge value={null} />);
    expect(screen.getByText("UNKNOWN")).toBeDefined();
  });

  it("renders DemoBadge with SIMULATED DEMO badge", () => {
    render(<DemoBadge />);
    expect(screen.getByText("SIMULATED DEMO")).toBeDefined();
  });
});
