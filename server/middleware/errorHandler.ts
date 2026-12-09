import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'Uploaded image exceeds the 5MB file size limit.' });
      return;
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      res.status(400).json({ message: 'You can upload at most 5 images per submission.' });
      return;
    }
    res.status(400).json({ message: err.message });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: 'Invalid resource identifier format.' });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({ message: messages[0] || 'Validation failed.', errors: messages });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({ message: 'A record with this unique value already exists.' });
    return;
  }

  if (err instanceof Error) {
    const statusCode =
      err.message.includes('Only JPG') || err.message.includes('Invalid') ? 400 : 500;
    if (statusCode === 500) {
      console.error('[Server Error]', err);
    }
    res.status(statusCode).json({
      message: statusCode === 500 ? 'An unexpected internal server error occurred.' : err.message,
    });
    return;
  }

  res.status(500).json({ message: 'An unexpected internal server error occurred.' });
}
