import bcrypt from 'bcrypt';
import { Employee } from '../models/Employee';
import { User } from '../models/User';
import { AppError, asyncHandler } from '../utils/errors';
import { optionalNonNegativeCents, requireBoolean, requireNonNegativeCents, requireObjectId, requireString } from '../utils/validation';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const listEmployees = asyncHandler(async (_req, res) => {
  const employees = await Employee.find().sort({ isActive: -1, name: 1 });
  const logins = await User.find({ role: 'EMPLOYEE', employeeId: { $in: employees.map((employee) => employee._id) } }).select(
    'employeeId email',
  );
  const loginByEmployeeId = new Map(logins.map((login) => [login.employeeId!.toString(), login.email]));

  const data = employees.map((employee) => ({
    ...employee.toObject(),
    hasLogin: loginByEmployeeId.has(employee._id.toString()),
    loginEmail: loginByEmployeeId.get(employee._id.toString()),
  }));

  res.json({ status: 'success', data: { employees: data } });
});

export const createEmployee = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const employee = await Employee.create({
    name: requireString(body.name, 'name'),
    position: requireString(body.position, 'position'),
    monthlySalaryCents: requireNonNegativeCents(body.monthlySalaryCents, 'monthlySalaryCents'),
    isActive: body.isActive === undefined ? true : requireBoolean(body.isActive, 'isActive'),
  });

  res.status(201).json({ status: 'success', data: { employee } });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(requireObjectId(req.params.id));
  if (!employee) throw new AppError('Employee not found', 404);
  res.json({ status: 'success', data: { employee } });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const update: Partial<{ name: string; position: string; monthlySalaryCents: number; isActive: boolean }> = {};

  if (body.name !== undefined) update.name = requireString(body.name, 'name');
  if (body.position !== undefined) update.position = requireString(body.position, 'position');
  const salary = optionalNonNegativeCents(body.monthlySalaryCents, 'monthlySalaryCents');
  if (salary !== undefined) update.monthlySalaryCents = salary;
  if (body.isActive !== undefined) update.isActive = requireBoolean(body.isActive, 'isActive');

  const employee = await Employee.findByIdAndUpdate(requireObjectId(req.params.id), update, {
    new: true,
    runValidators: true,
  });
  if (!employee) throw new AppError('Employee not found', 404);

  res.json({ status: 'success', data: { employee } });
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findByIdAndUpdate(
    requireObjectId(req.params.id),
    { isActive: false },
    { new: true, runValidators: true },
  );
  if (!employee) throw new AppError('Employee not found', 404);

  res.json({ status: 'success', data: { employee } });
});

const serializeLoginUser = (user: { _id: unknown; name: string; email: string; role: string; employeeId?: unknown }) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  employeeId: user.employeeId ? String(user.employeeId) : undefined,
});

export const getEmployeeLoginStatus = asyncHandler(async (req, res) => {
  const employeeId = requireObjectId(req.params.id);
  const employee = await Employee.findById(employeeId);
  if (!employee) throw new AppError('Employee not found', 404);

  const user = await User.findOne({ employeeId, role: 'EMPLOYEE' });
  res.json({ status: 'success', data: { hasLogin: Boolean(user), email: user?.email } });
});

export const createEmployeeLogin = asyncHandler(async (req, res) => {
  const employeeId = requireObjectId(req.params.id);
  const employee = await Employee.findById(employeeId);
  if (!employee) throw new AppError('Employee not found', 404);

  const existing = await User.findOne({ employeeId, role: 'EMPLOYEE' });
  if (existing) throw new AppError('This employee already has a login. Use reset password instead.', 409);

  const body = req.body as Record<string, unknown>;
  const email = requireString(body.email, 'email').toLowerCase();
  const temporaryPassword = requireString(body.temporaryPassword, 'temporaryPassword');

  if (!emailRegex.test(email)) throw new AppError('email must be valid');
  if (temporaryPassword.length < 8) throw new AppError('temporaryPassword must be at least 8 characters');

  const emailTaken = await User.findOne({ email });
  if (emailTaken) throw new AppError('A user with this email already exists', 409);

  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  const user = await User.create({
    name: employee.name,
    email,
    passwordHash,
    role: 'EMPLOYEE',
    employeeId: employee._id,
  });

  res.status(201).json({ status: 'success', data: { user: serializeLoginUser(user) } });
});

export const resetEmployeeLoginPassword = asyncHandler(async (req, res) => {
  const employeeId = requireObjectId(req.params.id);
  const user = await User.findOne({ employeeId, role: 'EMPLOYEE' });
  if (!user) throw new AppError('This employee does not have a login yet', 404);

  const body = req.body as Record<string, unknown>;
  const temporaryPassword = requireString(body.temporaryPassword, 'temporaryPassword');
  if (temporaryPassword.length < 8) throw new AppError('temporaryPassword must be at least 8 characters');

  user.passwordHash = await bcrypt.hash(temporaryPassword, 12);
  await user.save();

  res.json({ status: 'success', data: { user: serializeLoginUser(user) } });
});
