import {
  authorSchema,
  bookSchema,
  loginSchema,
  publisherSchema,
  registerSchema,
  validateForm,
} from "@/lib/validation";

describe("Zod validation schemas", () => {
  it("validates login credentials properly", () => {
    const invalid = validateForm(loginSchema, {
      email: "invalid-email",
      password: "",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.errors.email).toBe("Please enter a valid email address.");
      expect(invalid.errors.password).toBe("Secret incantation is required.");
    }

    const valid = validateForm(loginSchema, {
      email: "  admin@catalog.test ",
      password: "secret123",
    });
    expect(valid).toEqual({
      success: true,
      data: { email: "admin@catalog.test", password: "secret123" },
    });
  });

  it("enforces password length and confirmation match on register", () => {
    const mismatch = validateForm(registerSchema, {
      name: "A",
      email: "wizard@library.test",
      password: "short",
      password_confirmation: "different",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.errors.name).toBe("Name must be at least 2 characters.");
      expect(mismatch.errors.password).toBe(
        "Secret incantation must be at least 8 characters."
      );
      expect(mismatch.errors.password_confirmation).toBe(
        "Secret incantations do not match."
      );
    }

    const valid = validateForm(registerSchema, {
      name: "Minerva Vance",
      email: "minerva@library.test",
      password: "password123",
      password_confirmation: "password123",
    });
    expect(valid.success).toBe(true);
  });

  it("validates book ISBN, published year range, and required relations", () => {
    const invalid = validateForm(bookSchema, {
      title: "",
      isbn: "123",
      published_year: "1200",
      author_id: "",
      publisher_id: "",
      description: "",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.errors.title).toBeDefined();
      expect(invalid.errors.isbn).toContain("10 to 13 digits");
      expect(invalid.errors.published_year).toContain("between 1450");
      expect(invalid.errors.author_id).toBe("Please select a Master Author.");
      expect(invalid.errors.publisher_id).toBe(
        "Please select a Publishing House."
      );
    }

    const valid = validateForm(bookSchema, {
      title: "The Pixel Grimoire",
      isbn: "978-602-1001-01",
      published_year: "2024",
      author_id: "10",
      publisher_id: "20",
      description: "   ",
    });
    expect(valid).toEqual({
      success: true,
      data: {
        title: "The Pixel Grimoire",
        isbn: "978-602-1001-01",
        published_year: 2024,
        author_id: 10,
        publisher_id: 20,
        description: null,
      },
    });
  });

  it("validates author and publisher schemas with optional nullable fields", () => {
    const badAuthor = validateForm(authorSchema, { name: " ", bio: "" });
    expect(badAuthor.success).toBe(false);

    const goodAuthor = validateForm(authorSchema, {
      name: "  Elena Vance ",
      bio: "",
    });
    expect(goodAuthor).toEqual({
      success: true,
      data: { name: "Elena Vance", bio: null },
    });

    const badPublisher = validateForm(publisherSchema, {
      name: "X",
      address: "",
    });
    expect(badPublisher.success).toBe(false);

    const goodPublisher = validateForm(publisherSchema, {
      name: "Obsidian Press",
      address: "Jakarta, Indonesia",
    });
    expect(goodPublisher).toEqual({
      success: true,
      data: { name: "Obsidian Press", address: "Jakarta, Indonesia" },
    });
  });
});
