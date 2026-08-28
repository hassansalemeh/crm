import bcrypt from 'bcrypt';
import { User, USER_ROLES } from '../models/User';
import { signToken, type AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { requireEnum, requireString } from '../utils/validation';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const serializeUser = (user: { _id: unknown; name: string; email: string; role: string; employeeId?: unknown }) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  employeeId: user.employeeId ? String(user.employeeId) : undefined,
});

export const register = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const name = requireString(body.name, 'name');
  const email = requireString(body.email, 'email').toLowerCase();
  const password = requireString(body.password, 'password');
  const role = body.role === undefined ? 'ADMIN' : requireEnum(body.role, USER_ROLES, 'role');

  if (!emailRegex.test(email)) throw new AppError('email must be valid');
  if (password.length < 8) throw new AppError('password must be at least 8 characters');

  const existing = await User.findOne({ email });
  if (existing) throw new AppError('A user with this email already exists', 409);

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, role });
  const token = signToken(user._id.toString(), user.role, user.employeeId?.toString());

  res.status(201).json({ status: 'success', data: { user: serializeUser(user), token } });
});

export const login = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = requireString(body.email, 'email').toLowerCase();
  const password = requireString(body.password, 'password');

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw new AppError('Invalid email or password', 401);

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) throw new AppError('Invalid email or password', 401);

  const token = signToken(user._id.toString(), user.role, user.employeeId?.toString());
  res.json({ status: 'success', data: { user: serializeUser(user), token } });
});

export const me = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  if (!authReq.authUser) throw new AppError('Authentication required', 401);

  const user = await User.findById(authReq.authUser.id);
  if (!user) throw new AppError('User not found', 404);

  res.json({ status: 'success', data: { user: serializeUser(user) } });
});
