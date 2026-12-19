import { z } from "zod";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail<T = never>(
  error: string,
  fieldErrors?: Record<string, string>
): ActionResult<T> {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

export type ParseInputResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors: Record<string, string> };

export function parseInput<S extends z.ZodType>(
  schema: S,
  raw: unknown
): ParseInputResult<z.output<S>> {
  const result = schema.safeParse(raw);
  if (result.success) return { success: true, data: result.data };

  const fieldErrors: Record<string, string> = {};
  let error = "Please check the highlighted fields.";

  for (const issue of result.error.issues) {
    const path = issue.path.map((segment) => String(segment)).join(".");
    if (!path) {
      error = issue.message;
      continue;
    }
    if (!fieldErrors[path]) fieldErrors[path] = issue.message;
  }

  return { success: false, error, fieldErrors };
}
