import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RegisterForm, { validateRegistration } from "@/app/register/RegisterForm";

jest.mock("next-auth/react", () => ({ signIn: jest.fn() }));

const valid = { name: "Muhammad Abubakar", username: "abubakar", email: "fa23-bcs-054@cui.edu.pk", regNo: "FA23-BCS-054", password: "secret123", confirm: "secret123" };

describe("RegisterForm", () => {
  it("accepts valid details and flags each invalid field", () => {
    expect(validateRegistration(valid)).toEqual({});
    const e = validateRegistration({ name: "A", username: "a b", email: "nope", regNo: "054", password: "short", confirm: "other" });
    expect(Object.keys(e).sort()).toEqual(["confirm", "email", "name", "password", "regNo", "username"]);
  });

  it("shows inline errors and does not call the API when the form is empty", async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy;
    render(<RegisterForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("shows the API's 409 message on the username field", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: { code: "USERNAME_TAKEN", message: "That username is already taken" } }),
    });
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText("Full name"), valid.name);
    await userEvent.type(screen.getByLabelText("Username"), "student1");
    await userEvent.type(screen.getByLabelText("University email"), valid.email);
    await userEvent.type(screen.getByLabelText("Password"), valid.password);
    await userEvent.type(screen.getByLabelText("Repeat password"), valid.password);
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("That username is already taken")).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toHaveAttribute("aria-invalid", "true");
  });
});
