import { PAYMENT_STATUSES, Payment } from '../models/Payment';
import { Project } from '../models/Project';
import { createClientPaymentInflow } from '../services/cashLedgerService';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  optionalEnum,
  optionalNonNegativeCents,
  optionalString,
  requireDate,
  requireEnum,
  requireNonNegativeCents,
  requireObjectId,
  requireString,
} from '../utils/validation';

export const listPayments = asyncHandler(async (_req, res) => {
  const payments = await Payment.find().populate('project', 'name clientName status totalFeeCents').sort({ dueDate: 1 });
  res.json({ status: 'success', data: { payments } });
});

export const createPayment = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const projectId = requireObjectId(body.project, 'project');
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);

  const payment = await Payment.create({
    project: projectId,
    name: requireString(body.name, 'name'),
    amountCents: requireNonNegativeCents(body.amountCents, 'amountCents'),
    dueDate: requireDate(body.dueDate, 'dueDate'),
    receivedDate: optionalDate(body.receivedDate, 'receivedDate'),
    status: body.status === undefined ? 'EXPECTED' : requireEnum(body.status, PAYMENT_STATUSES, 'status'),
  });

  res.status(201).json({ status: 'success', data: { payment } });
});

export const getPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(requireObjectId(req.params.id)).populate('project', 'name clientName status');
  if (!payment) throw new AppError('Payment not found', 404);
  res.json({ status: 'success', data: { payment } });
});

export const updatePayment = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const update: Record<string, unknown> = {};

  if (body.project !== undefined) update.project = requireObjectId(body.project, 'project');
  if (body.name !== undefined) update.name = optionalString(body.name);
  const amount = optionalNonNegativeCents(body.amountCents, 'amountCents');
  if (amount !== undefined) update.amountCents = amount;
  const dueDate = optionalDate(body.dueDate, 'dueDate');
  if (dueDate !== undefined) update.dueDate = dueDate;
  const receivedDate = optionalDate(body.receivedDate, 'receivedDate');
  if (receivedDate !== undefined) update.receivedDate = receivedDate;
  const status = optionalEnum(body.status, PAYMENT_STATUSES, 'status');
  if (status !== undefined) update.status = status;

  const payment = await Payment.findByIdAndUpdate(requireObjectId(req.params.id), update, {
    new: true,
    runValidators: true,
  });
  if (!payment) throw new AppError('Payment not found', 404);

  res.json({ status: 'success', data: { payment } });
});

export const markPaymentReceived = asyncHandler(async (req, res) => {
  const paymentId = requireObjectId(req.params.id);
  const existingPayment = await Payment.findById(paymentId);
  if (!existingPayment) throw new AppError('Payment not found', 404);

  const wasAlreadyReceived = existingPayment.status === 'RECEIVED';
  const receivedDate = existingPayment.receivedDate ?? new Date();

  const payment = await Payment.findByIdAndUpdate(
    paymentId,
    { status: 'RECEIVED', receivedDate },
    { returnDocument: 'after', runValidators: true },
  );
  if (!payment) throw new AppError('Payment not found', 404);

  const cashTransaction =
    wasAlreadyReceived || payment.receivedBeforeOpeningBalanceDate ? null : await createClientPaymentInflow(payment);

  // A project sits in WAITING_PAYMENT purely because no money has come in yet — once the first
  // payment clears, work can start, so move it forward automatically instead of leaving the owner
  // stuck with a stale status they have no way to change from here.
  await Project.updateOne({ _id: payment.project, status: 'WAITING_PAYMENT' }, { status: 'IN_PROGRESS' });

  // Once every milestone is settled (received or cancelled — nothing left outstanding), the project
  // is done from a billing standpoint, so close it out automatically. Gated on !wasAlreadyReceived so
  // a harmless re-click on an already-received payment can't re-run this and stomp a status the owner
  // deliberately changed since (e.g. back to ON_HOLD) — it only fires on a genuinely new receipt.
  if (!wasAlreadyReceived) {
    const outstandingCount = await Payment.countDocuments({
      project: payment.project,
      status: { $in: ['EXPECTED', 'OVERDUE'] },
    });
    if (outstandingCount === 0) {
      await Project.updateOne(
        { _id: payment.project, status: { $nin: ['COMPLETED', 'CANCELLED'] } },
        { status: 'COMPLETED' },
      );
    }
  }

  res.json({ status: 'success', data: { payment, cashTransaction } });
});

export const listProjectPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ project: requireObjectId(req.params.projectId, 'projectId') }).sort({
    dueDate: 1,
  });
  res.json({ status: 'success', data: { payments } });
});
