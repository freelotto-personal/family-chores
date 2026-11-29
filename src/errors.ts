// A message meant for the person using the app, with the HTTP status to send it with.
export class HttpError extends Error { constructor(public status: number, msg: string, public extra: Record<string, unknown> = {}) { super(msg); } }
export const fail = (msg: string, status = 400, extra: Record<string, unknown> = {}): never => { throw new HttpError(status, msg, extra); };
