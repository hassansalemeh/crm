import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';

export const notFound = (req: Request, res: Response): void => {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const statusCode = error instanceof AppError ? error.statusCode : 500;

  res.status(statusCode).json({
    status: 'error',
    message: error.message || 'Unexpected server error',
    ...(process.env.NODE_ENV !== 'production' && statusCode === 500 ? { stack: error.stack } : {}),
  });
};
