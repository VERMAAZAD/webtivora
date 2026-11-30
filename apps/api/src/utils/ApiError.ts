export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
  static notFound(msg = "Resource not found") { return new ApiError(404, "NOT_FOUND", msg); }
  static badRequest(msg: string, details?: unknown) { return new ApiError(400, "BAD_REQUEST", msg, details); }
}
