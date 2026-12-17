import type { Request } from "express";

export function successEnvelope<T>(req: Request, data: T) {
  return {
    data,
    error: null,
    meta: {
      requestId: req.requestId
    }
  };
}

export function errorEnvelope(req: Request, code: string, message: string) {
  return {
    data: null,
    error: {
      code,
      message
    },
    meta: {
      requestId: req.requestId
    }
  };
}
