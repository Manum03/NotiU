// define un error http personalizado para controlar respuestas de la api
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: string[],
  ) {
    super(message);
    this.name = "HttpError";
  }
}
