import { z } from "zod";

const MAX_PUBLICATION_YEAR = new Date().getFullYear() + 1;

const emailField = z
  .string()
  .trim()
  .min(1, "Owl Post address is required.")
  .max(255, "Owl Post address must not exceed 255 characters.")
  .pipe(z.email({ error: "Please enter a valid email address." }));

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Secret incantation is required.")
    .max(128, "Secret incantation must not exceed 128 characters."),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Wizard or Witch name is required.")
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name must not exceed 100 characters."),
    email: emailField,
    password: z
      .string()
      .min(1, "Secret incantation is required.")
      .min(8, "Secret incantation must be at least 8 characters.")
      .max(128, "Secret incantation must not exceed 128 characters."),
    password_confirmation: z
      .string()
      .min(1, "Please confirm your secret incantation."),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Secret incantations do not match.",
    path: ["password_confirmation"],
  });

export const bookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Tome title is required.")
    .min(2, "Tome title must be at least 2 characters.")
    .max(255, "Tome title must not exceed 255 characters."),
  isbn: z
    .string()
    .trim()
    .min(1, "ISBN is required.")
    .max(25, "ISBN must not exceed 25 characters.")
    .refine(
      (val) => {
        if (!/^[\dXx\-\s]+$/.test(val)) return false;
        const cleanLen = val.replace(/[\-\s]/g, "").length;
        return cleanLen >= 10 && cleanLen <= 13;
      },
      {
        message: "ISBN must contain 10 to 13 digits (hyphens allowed).",
      }
    ),
  published_year: z
    .string()
    .trim()
    .min(1, "Published era (year) is required.")
    .refine((val) => /^\d{4}$/.test(val), {
      message: "Published era must be a valid 4-digit year.",
    })
    .transform((val) => Number(val))
    .refine((year) => year >= 1450 && year <= MAX_PUBLICATION_YEAR, {
      message: `Published era must be between 1450 and ${MAX_PUBLICATION_YEAR}.`,
    }),
  author_id: z
    .string()
    .trim()
    .min(1, "Please select a Master Author.")
    .transform((val) => Number(val))
    .refine((id) => Number.isInteger(id) && id > 0, {
      message: "Please select a valid Master Author.",
    }),
  publisher_id: z
    .string()
    .trim()
    .min(1, "Please select a Publishing House.")
    .transform((val) => Number(val))
    .refine((id) => Number.isInteger(id) && id > 0, {
      message: "Please select a valid Publishing House.",
    }),
  description: z
    .string()
    .trim()
    .max(2000, "Arcane synopsis must not exceed 2000 characters.")
    .transform((val) => (val === "" ? null : val)),
});

export const authorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Author name is required.")
    .min(2, "Author name must be at least 2 characters.")
    .max(150, "Author name must not exceed 150 characters."),
  bio: z
    .string()
    .trim()
    .max(1000, "Short bio must not exceed 1000 characters.")
    .transform((val) => (val === "" ? null : val)),
});

export const publisherSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Publishing house name is required.")
    .min(2, "Publishing house name must be at least 2 characters.")
    .max(150, "Publishing house name must not exceed 150 characters."),
  address: z
    .string()
    .trim()
    .max(500, "Realm / address must not exceed 500 characters.")
    .transform((val) => (val === "" ? null : val)),
});

export type LoginValidated = z.infer<typeof loginSchema>;
export type RegisterValidated = z.infer<typeof registerSchema>;
export type BookValidated = z.infer<typeof bookSchema>;
export type AuthorValidated = z.infer<typeof authorSchema>;
export type PublisherValidated = z.infer<typeof publisherSchema>;

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

export function validateForm<T>(
  schema: z.ZodType<T>,
  input: unknown
): ValidationResult<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return { success: false, errors };
}
