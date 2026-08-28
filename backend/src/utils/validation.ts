import mongoose from 'mongoose';
import { AppError } from './errors';

export const requireString = (value: unknown, fieldName: string): string => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${fieldName} is required`);
  }

  return value.trim();
};

export const optionalString = (value: unknown): string | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new AppError('Invalid text value');
  return value.trim();
};

export const requireDate = (value: unknown, fieldName: string): Date => {
  const date = new Date(requireString(value, fieldName));
  if (Number.isNaN(date.getTime())) throw new AppError(`${fieldName} must be a valid date`);
  return date;
};

export const optionalDate = (value: unknown, fieldName: string): Date | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new AppError(`${fieldName} must be a valid date`);
  return date;
};

export const requireEnum = <T extends string>(value: unknown, values: readonly T[], fieldName: string): T => {
  if (typeof value !== 'string' || !values.includes(value as T)) {
    throw new AppError(`${fieldName} must be one of: ${values.join(', ')}`);
  }

  return value as T;
};

export const optionalEnum = <T extends string>(
  value: unknown,
  values: readonly T[],
  fieldName: string,
): T | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  return requireEnum(value, values, fieldName);
};

export const requireBoolean = (value: unknown, fieldName: string): boolean => {
  if (typeof value !== 'boolean') throw new AppError(`${fieldName} must be true or false`);
  return value;
};

export const requireObjectId = (value: unknown, fieldName = 'id'): string => {
  const id = requireString(value, fieldName);
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError(`${fieldName} must be a valid id`);
  return id;
};

export const optionalObjectId = (value: unknown, fieldName = 'id'): string | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  return requireObjectId(value, fieldName);
};

export const optionalNonNegativeInteger = (value: unknown, fieldName: string): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new AppError(`${fieldName} must be a non-negative integer`);
  }

  return value;
};

export const requireNonNegativeCents = (value: unknown, fieldName: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new AppError(`${fieldName} must be a non-negative integer in cents`);
  }

  return value;
};

export const optionalNonNegativeCents = (value: unknown, fieldName: string): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  return requireNonNegativeCents(value, fieldName);
};

export const optionalPercentage = (value: unknown, fieldName: string): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'number' || value < 0 || value > 100) {
    throw new AppError(`${fieldName} must be between 0 and 100`);
  }

  return value;
};
