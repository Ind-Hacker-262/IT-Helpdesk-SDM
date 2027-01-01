import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "A conflicting state change occurred.") {
    super(message, 409, "CONFLICT");
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed.", fieldErrors?: Record<string, string[]>) {
    super(message, 422, "VALIDATION_ERROR", fieldErrors);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests. Please try again shortly.") {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
  }
}

export interface ActionResult<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}

/** Converts unknown thrown values into safe client responses without leaking internal traces. */
export function toActionError(err: unknown): ActionResult<never> {
  if (err instanceof AppError) {
    return {
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        fieldErrors: err.fieldErrors,
      },
    };
  }
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_root";
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    const firstMessage = err.issues[0]?.message ?? "Please review the highlighted fields.";
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: firstMessage,
        fieldErrors,
      },
    };
  }
  console.error("[IT-Helpdesk] Unexpected server action error:", err);
  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred. Please try again.",
    },
  };
}

/** Converts errors into safe JSON HTTP responses for Route Handlers. */
export function toJsonErrorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          fieldErrors: err.fieldErrors,
        },
      },
      { status: err.statusCode },
    );
  }
  if (err instanceof ZodError) {
    const result = toActionError(err);
    return NextResponse.json({ error: result.error }, { status: 422 });
  }
  console.error("[IT-Helpdesk] Unexpected API error:", err);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 },
  );
}
