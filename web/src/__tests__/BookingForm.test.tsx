import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingForm from "@/components/dashboard/BookingForm";

const resources = [
  { id: 1, name: "Arduino Uno R3 Kit", availableQuantity: 12 },
  { id: 2, name: "VR Headset (Meta Quest 3)", availableQuantity: 0 },
];

describe("BookingForm", () => {
  it("shows a validation message and does not submit when no equipment is chosen", async () => {
    const onSubmit = jest.fn();
    render(<BookingForm resources={resources} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: /request loan/i }));

    expect(screen.getByText("Please choose the equipment you want to borrow.")).toBeInTheDocument();
    expect(screen.getByLabelText("Equipment")).toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects an empty quantity and submits valid values", async () => {
    const onSubmit = jest.fn();
    render(<BookingForm resources={resources} onSubmit={onSubmit} />);

    await userEvent.selectOptions(screen.getByLabelText("Equipment"), "1");
    await userEvent.clear(screen.getByLabelText("Quantity"));
    await userEvent.click(screen.getByRole("button", { name: /request loan/i }));
    expect(screen.getByText(/quantity must be a whole number/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("Quantity"), "2");
    await userEvent.type(screen.getByLabelText(/purpose/i), "FYP demo");
    await userEvent.click(screen.getByRole("button", { name: /request loan/i }));
    expect(onSubmit).toHaveBeenCalledWith({ equipmentId: 1, quantity: 2, purpose: "FYP demo" });
  });

  it("shows the API's 409 message next to the form", () => {
    render(
      <BookingForm
        resources={resources}
        onSubmit={jest.fn()}
        apiError={{ status: 409, message: "Not enough units left: requested 3, only 2 available" }}
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Not enough units left");
    expect(alert).toHaveTextContent("requested 3, only 2 available");
  });
});
