import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  fieldErrorsFrom,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";

const validRegistration = {
  fullName: "  Wanjiku Kamau ",
  email: "  Teacher@Example.CO.KE ",
  password: "Sup3rSecret",
  confirmPassword: "Sup3rSecret",
  acceptTerms: "on",
};

describe("registerSchema", () => {
  it("accepts valid input and normalises name and email", () => {
    const r = registerSchema.safeParse(validRegistration);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("teacher@example.co.ke");
      expect(r.data.fullName).toBe("Wanjiku Kamau");
    }
  });

  it("does not accept a role field (role can never come from the client)", () => {
    const r = registerSchema.safeParse({ ...validRegistration, role: "admin" });
    expect(r.success).toBe(true);
    if (r.success) expect("role" in r.data).toBe(false);
  });

  it.each([
    ["short password", { password: "Ab1", confirmPassword: "Ab1" }, "password"],
    ["no number", { password: "OnlyLetters", confirmPassword: "OnlyLetters" }, "password"],
    ["no letter", { password: "12345678", confirmPassword: "12345678" }, "password"],
    ["over 72 chars", { password: "a1".repeat(40), confirmPassword: "a1".repeat(40) }, "password"],
    ["mismatch", { confirmPassword: "Different1" }, "confirmPassword"],
    ["bad email", { email: "not-an-email" }, "email"],
    ["terms not accepted", { acceptTerms: "" }, "acceptTerms"],
    ["name too short", { fullName: "A" }, "fullName"],
    ["html in name", { fullName: "<script>alert(1)</script>" }, "fullName"],
  ])("rejects %s", (_name, override, field) => {
    const r = registerSchema.safeParse({ ...validRegistration, ...override });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrorsFrom(r.error)[field]?.length).toBeGreaterThan(0);
  });
});

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("rejects empty password and bad email", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
});

describe("password reset and change", () => {
  it("requires matching strong passwords", () => {
    expect(resetPasswordSchema.safeParse({ password: "Good1234", confirmPassword: "Good1234" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "Good1234", confirmPassword: "Good12345" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "weak", confirmPassword: "weak" }).success).toBe(false);
  });
  it("rejects reusing the current password", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "Good1234", password: "Good1234", confirmPassword: "Good1234" });
    expect(r.success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("normalises the phone number", () => {
    const r = profileSchema.safeParse({ fullName: "Otieno", phone: "0712 345 678" });
    expect(r.success && r.data.phone).toBe("254712345678");
  });
  it("allows an empty phone (stored as null)", () => {
    const r = profileSchema.safeParse({ fullName: "Otieno", phone: "" });
    expect(r.success && r.data.phone).toBeNull();
  });
  it("rejects an invalid phone", () => {
    expect(profileSchema.safeParse({ fullName: "Otieno", phone: "12345" }).success).toBe(false);
  });
});
