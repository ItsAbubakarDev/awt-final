import { render, screen } from "@testing-library/react";
import ResourceCard from "@/components/ResourceCard";
import type { Resource } from "@/lib/types";

const base: Resource = {
  id: 3,
  name: "Digital Oscilloscope",
  description: "100 MHz 2-channel digital storage oscilloscope.",
  category: "Test & Measurement",
  lab: "Electronics Lab",
  totalQuantity: 3,
  availableQuantity: 2,
  onLoan: 1,
};

describe("ResourceCard", () => {
  it("shows its availability and links to the detail page", () => {
    render(<ResourceCard resource={base} />);
    expect(screen.getByRole("heading", { name: "Digital Oscilloscope" })).toBeInTheDocument();
    expect(screen.getByTestId("availability")).toHaveTextContent("2 of 3 available");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/resources/3");
    expect(screen.getByText("EQ-0003")).toBeInTheDocument();
    // one cell per unit: 2 free + 1 on loan, described for screen readers
    expect(screen.getByRole("img", { name: "2 of 3 available (1 on loan)" })).toBeInTheDocument();
  });

  it("marks equipment with no units left as unavailable", () => {
    render(<ResourceCard resource={{ ...base, availableQuantity: 0, onLoan: 3 }} />);
    const badge = screen.getByTestId("availability");
    expect(badge).toHaveTextContent("None available");
    expect(badge).toHaveClass("text-danger");
  });
});
