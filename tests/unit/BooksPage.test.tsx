import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BooksPage from "@/app/(protected)/books/page";

const mockShowToast = jest.fn();
const mockRefreshCounts = jest.fn();
const mockApiGet = jest.fn();
const mockApiPost = jest.fn();
const mockApiPut = jest.fn();
const mockApiDelete = jest.fn();

jest.mock("@/lib/apiClient", () => {
  const actual = jest.requireActual("@/lib/apiClient");
  return {
    ...actual,
    apiGet: (...args: unknown[]) => mockApiGet(...args),
    apiPost: (...args: unknown[]) => mockApiPost(...args),
    apiPut: (...args: unknown[]) => mockApiPut(...args),
    apiDelete: (...args: unknown[]) => mockApiDelete(...args),
  };
});

jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({
    showToast: mockShowToast,
    toasts: [],
    dismissToast: jest.fn(),
  }),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    refreshCatalogCounts: mockRefreshCounts,
    user: { id: 1, name: "Admin", email: "admin@catalog.test" },
    isAuthenticated: true,
    isLoading: false,
  }),
}));

describe("BooksPage", () => {
  const sampleBooks = [
    {
      id: 1,
      title: "The Pixel Grimoire",
      isbn: "978-602-1001-01",
      published_year: 2024,
      description: "Digital folklore tome",
      author_id: 10,
      publisher_id: 20,
      author: { id: 10, name: "Elena Vance", bio: null },
      publisher: { id: 20, name: "Obsidian Press", address: "Jakarta" },
    },
  ];

  const sampleAuthors = [{ id: 10, name: "Elena Vance", bio: null }];
  const samplePublishers = [
    { id: 20, name: "Obsidian Press", address: "Jakarta" },
  ];

  beforeEach(() => {
    mockShowToast.mockReset();
    mockRefreshCounts.mockReset();
    mockApiGet.mockReset();
    mockApiPost.mockReset();
    mockApiPut.mockReset();
    mockApiDelete.mockReset();

    mockApiGet.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/books") {
        return {
          success: true,
          code: "OK",
          message: "Books fetched",
          data: sampleBooks,
          meta: { current_page: 1, per_page: 10, total: 1, last_page: 1 },
        };
      }
      if (endpoint === "/authors") {
        return {
          success: true,
          code: "OK",
          message: "Authors fetched",
          data: sampleAuthors,
          meta: { current_page: 1, per_page: 100, total: 1, last_page: 1 },
        };
      }
      return {
        success: true,
        code: "OK",
        message: "Publishers fetched",
        data: samplePublishers,
        meta: { current_page: 1, per_page: 100, total: 1, last_page: 1 },
      };
    });
  });

  it("renders fetched spellbooks and opens Transfigure & Evanesco modals", async () => {
    mockApiDelete.mockResolvedValueOnce({
      success: true,
      code: "OK",
      message: "Book deleted successfully.",
      data: null,
    });

    render(<BooksPage />);

    await waitFor(() => {
      expect(screen.getByText("The Pixel Grimoire")).toBeInTheDocument();
      expect(screen.getByText("978-602-1001-01")).toBeInTheDocument();
      expect(screen.getByText("Revealing 1–1 of 1 tomes")).toBeInTheDocument();
    });

    // Open Transfigure (Edit) Modal
    fireEvent.click(
      screen.getByRole("button", { name: /Transfigure The Pixel Grimoire/i })
    );
    expect(screen.getByText("Transfigure Tome")).toBeInTheDocument();
    expect(screen.getByDisplayValue("The Pixel Grimoire")).toBeInTheDocument();

    // Close modal via Escape
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText("Transfigure Tome")).not.toBeInTheDocument();

    // Open Evanesco (Delete) Modal & confirm
    fireEvent.click(
      screen.getByRole("button", { name: /Evanesco The Pixel Grimoire/i })
    );
    expect(screen.getByText("Cast Evanesco?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Cast Evanesco/i }));

    await waitFor(() => {
      expect(mockApiDelete).toHaveBeenCalledWith("/books/1");
      expect(mockShowToast).toHaveBeenCalledWith(
        "Book deleted successfully.",
        "info"
      );
    });
  });

  it("filters books when selecting an author from dropdown", async () => {
    render(<BooksPage />);

    await waitFor(() => {
      expect(screen.getByText("The Pixel Grimoire")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Filter by Master Author/i), {
      target: { value: "10" },
    });

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        "/books",
        expect.objectContaining({
          author_id: "10",
          page: 1,
        })
      );
    });
  });
});
