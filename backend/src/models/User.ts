import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const USER_ROLES = ['ADMIN', 'OWNER', 'EMPLOYEE'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  employeeId?: Types.ObjectId;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'ADMIN', required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee' },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', userSchema);
