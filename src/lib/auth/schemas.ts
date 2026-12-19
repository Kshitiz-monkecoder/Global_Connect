import { z } from "zod";
import { messages } from "@/lib/messages";

const emailField = z
  .string()
  .trim()
  .min(1, messages.auth.emailRequired())
  .email(messages.auth.invalidEmail());

const passwordField = z
  .string()
  .min(8, messages.auth.passwordTooShort());

export const signupSchema = z
  .object({
    fullName: z.string().trim().max(120),
    email: emailField,
    phone: z.string().trim().max(40),
    password: passwordField,
    confirmPassword: z.string(),
    agreeTerms: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: messages.auth.passwordMismatch(),
      });
    }
    if (!data.agreeTerms) {
      ctx.addIssue({
        code: "custom",
        path: ["agreeTerms"],
        message: messages.auth.termsRequired(),
      });
    }
  });

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: messages.auth.passwordMismatch(),
      });
    }
  });
