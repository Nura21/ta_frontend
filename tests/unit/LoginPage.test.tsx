import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import LoginPage from "@/app/login/page";
import { ApiError } from "@/lib/apiClient";

const mockReplace = jest.fn();
const mockLogin = jest.fn();
const mockRegister = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
  }),
  usePathname: () => "/login",
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    isAuthenticated: false,
    isLoading: false,
  }),
}));

describe("LoginPage", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReplace.mockReset();
    mockLogin.mockReset();
    mockRegister.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("plays the 1450ms Astrolabe intro and reveals the Enchanted Grimoire card", () => {
    render(<LoginPage />);

    expect(
      screen.getByText(/Summoning the Great Library/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/I Solemnly Swear/i)).not.toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(screen.getByText(/I Solemnly Swear/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Cast Alohomora/i })
    ).toBeInTheDocument();
  });

  it("toggles between Login and Register modes with Wizard Name and Confirm Incantation fields", () => {
    render(<LoginPage />);

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    fireEvent.click(screen.getByRole("button", { name: /Sign the Parchment/i }));

    expect(screen.getByText(/Enroll in the Library/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Wizard or Witch Name/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Confirm Secret Incantation/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Seal the Parchment/i })
    ).toBeInTheDocument();
  });

  it("validates invalid email and empty password via Zod before sending to backend", () => {
    render(<LoginPage />);

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    fireEvent.change(screen.getByLabelText(/Owl Post Address/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Cast Alohomora/i }));

    expect(mockLogin).not.toHaveBeenCalled();
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Secret incantation is required.")
    ).toBeInTheDocument();
  });

  it("displays Laravel 422 backend validation errors verbatim under fields", async () => {
    mockLogin.mockRejectedValueOnce(
      new ApiError("Invalid owl post or secret incantation.", 422, "VALIDATION_ERROR", {
        email: ["These credentials do not match our records."],
      })
    );

    render(<LoginPage />);

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    fireEvent.change(screen.getByLabelText(/Owl Post Address/i), {
      target: { value: "librarian@greatlibrary.edu" },
    });
    fireEvent.change(screen.getByLabelText(/^Secret Incantation$/i), {
      target: { value: "wrong-incantation" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Cast Alohomora/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "librarian@greatlibrary.edu",
        password: "wrong-incantation",
      });
      expect(
        screen.getByText("Invalid owl post or secret incantation.")
      ).toBeInTheDocument();
      expect(
        screen.getByText("These credentials do not match our records.")
      ).toBeInTheDocument();
    });
  });
});
