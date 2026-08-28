import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from '../config/database';
import { CompanyFinancialSettings } from '../models/CompanyFinancialSettings';
import { CashTransaction } from '../models/CashTransaction';
import { Employee } from '../models/Employee';
import { Expense } from '../models/Expense';
import { Payment } from '../models/Payment';
import { Project } from '../models/Project';
import { User } from '../models/User';
import { toCents } from '../utils/money';

dotenv.config();

const DAY_MS = 24 * 60 * 60 * 1000;
const addDays = (days: number): Date => new Date(Date.now() + days * DAY_MS);

const runSeed = async (): Promise<void> => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    Expense.deleteMany({}),
    Project.deleteMany({}),
    Payment.deleteMany({}),
    CashTransaction.deleteMany({}),
    CompanyFinancialSettings.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Nextudio123!', 12);
  await User.create([
    {
      name: 'Demo Admin',
      email: 'admin@nextudio.local',
      passwordHash,
      role: 'ADMIN',
    },
    {
      name: 'Senior Owner',
      email: 'owner@nextudio.local',
      passwordHash,
      role: 'OWNER',
    },
  ]);

  const employees = await Employee.create([
    { name: 'Architect 1', position: 'Architect', monthlySalaryCents: toCents(1800), isActive: true },
    { name: 'Architect 2', position: 'Architect', monthlySalaryCents: toCents(1300), isActive: true },
    { name: 'Architect 3', position: 'Architect', monthlySalaryCents: toCents(1150), isActive: true },
    { name: 'Senior Owner 1', position: 'Principal Architect', monthlySalaryCents: toCents(2000), isActive: true },
    { name: 'Senior Owner 2', position: 'Managing Partner', monthlySalaryCents: toCents(2000), isActive: true },
  ]);

  await Expense.create([
    {
      name: 'Studio rent',
      category: 'RENT',
      amountCents: toCents(1600),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Electricity and water',
      category: 'ELECTRICITY',
      amountCents: toCents(450),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Internet and phones',
      category: 'INTERNET',
      amountCents: toCents(250),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Design software licenses',
      category: 'SOFTWARE',
      amountCents: toCents(650),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Accounting retainer',
      category: 'ACCOUNTING',
      amountCents: toCents(300),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Transportation allowance',
      category: 'TRANSPORTATION',
      amountCents: toCents(200),
      type: 'RECURRING',
      date: new Date(),
      isRecurring: true,
      isActive: true,
    },
    {
      name: 'Office model materials',
      category: 'OFFICE',
      amountCents: toCents(420),
      type: 'ONE_TIME',
      date: addDays(-5),
      isRecurring: false,
      isActive: true,
    },
  ]);

  await CompanyFinancialSettings.create({
    openingCashBalanceCents: toCents(42000),
    openingBalanceDate: new Date(),
    reserveMonths: 3,
    ownerCount: 2,
    dataMode: 'DEMO',
  });

  const [
    waitingProject,
    waterfront,
    hillside,
    gallery,
    villa,
    courtyard,
    completed,
  ] = await Project.create([
    {
      name: 'Demo Architectural Project',
      clientName: 'Private Residential Client',
      description: 'Concept package on hold until the initial deposit is received. Work has not started.',
      totalFeeCents: toCents(6500),
      status: 'WAITING_PAYMENT',
      expectedEndDate: addDays(42),
      estimatedDurationWeeks: 6,
      estimatedRemainingCostCents: toCents(1800),
      assignedEmployees: [{ employee: employees[0]._id, allocationPercentage: 40 }],
    },
    {
      name: 'Waterfront Residence Renovation',
      clientName: 'Harbor View Holdings',
      description: 'Interior architecture and permit coordination for a waterfront residence.',
      totalFeeCents: toCents(28000),
      status: 'IN_PROGRESS',
      startDate: addDays(-35),
      expectedEndDate: addDays(45),
      estimatedDurationWeeks: 12,
      estimatedRemainingCostCents: toCents(4200),
      assignedEmployees: [
        { employee: employees[0]._id, allocationPercentage: 60 },
        { employee: employees[3]._id, allocationPercentage: 20 },
      ],
    },
    {
      name: 'Hillside Apartments Feasibility',
      clientName: 'Cedars Development',
      description: 'Feasibility drawings with one late milestone.',
      totalFeeCents: toCents(18000),
      status: 'ON_HOLD',
      startDate: addDays(-50),
      expectedEndDate: addDays(20),
      estimatedDurationWeeks: 10,
      estimatedRemainingCostCents: toCents(2500),
      assignedEmployees: [{ employee: employees[1]._id, allocationPercentage: 50 }],
    },
    {
      name: 'Boutique Gallery Fit-Out',
      clientName: 'Stone Line Gallery',
      description: 'Nearly complete construction drawings.',
      totalFeeCents: toCents(15000),
      status: 'IN_PROGRESS',
      startDate: addDays(-70),
      expectedEndDate: addDays(12),
      estimatedDurationWeeks: 9,
      estimatedRemainingCostCents: toCents(900),
      assignedEmployees: [{ employee: employees[2]._id, allocationPercentage: 35 }],
    },
    {
      name: 'Mountain Villa Concept',
      clientName: 'Aline Karami',
      description: 'High-touch concept package with substantial remaining design time.',
      totalFeeCents: toCents(36000),
      status: 'IN_PROGRESS',
      startDate: addDays(-14),
      expectedEndDate: addDays(82),
      estimatedDurationWeeks: 14,
      estimatedRemainingCostCents: toCents(9500),
      assignedEmployees: [
        { employee: employees[0]._id, allocationPercentage: 30 },
        { employee: employees[1]._id, allocationPercentage: 40 },
        { employee: employees[4]._id, allocationPercentage: 20 },
      ],
    },
    {
      name: 'Courtyard House Permit Set',
      clientName: 'Noura Saliba',
      description: 'Planned project awaiting final approval.',
      totalFeeCents: toCents(22000),
      status: 'PLANNED',
      expectedEndDate: addDays(100),
      estimatedDurationWeeks: 11,
      estimatedRemainingCostCents: toCents(5200),
      assignedEmployees: [{ employee: employees[2]._id, allocationPercentage: 45 }],
    },
    {
      name: 'Urban Loft Completion',
      clientName: 'Studio North',
      description: 'Completed design package and fully collected fee.',
      totalFeeCents: toCents(12000),
      status: 'COMPLETED',
      startDate: addDays(-120),
      expectedEndDate: addDays(-20),
      actualEndDate: addDays(-18),
      estimatedDurationWeeks: 8,
      estimatedRemainingCostCents: 0,
      assignedEmployees: [{ employee: employees[1]._id, allocationPercentage: 25 }],
    },
  ]);

  await Payment.create([
    { project: waitingProject._id, name: 'Deposit', amountCents: toCents(2600), dueDate: addDays(10), status: 'EXPECTED' },
    {
      project: waitingProject._id,
      name: 'Second milestone',
      amountCents: toCents(1950),
      dueDate: addDays(28),
      status: 'EXPECTED',
    },
    { project: waitingProject._id, name: 'Final', amountCents: toCents(1950), dueDate: addDays(42), status: 'EXPECTED' },
    { project: waterfront._id, name: 'Deposit', amountCents: toCents(10000), dueDate: addDays(-30), receivedDate: addDays(-28), status: 'RECEIVED' },
    { project: waterfront._id, name: 'Design development', amountCents: toCents(9000), dueDate: addDays(18), status: 'EXPECTED' },
    { project: waterfront._id, name: 'Permit set', amountCents: toCents(9000), dueDate: addDays(70), status: 'EXPECTED' },
    { project: hillside._id, name: 'Initial payment', amountCents: toCents(6000), dueDate: addDays(-45), receivedDate: addDays(-42), status: 'RECEIVED' },
    { project: hillside._id, name: 'Feasibility milestone', amountCents: toCents(6000), dueDate: addDays(-7), status: 'OVERDUE' },
    { project: hillside._id, name: 'Final package', amountCents: toCents(6000), dueDate: addDays(24), status: 'EXPECTED' },
    { project: gallery._id, name: 'Deposit', amountCents: toCents(6000), dueDate: addDays(-60), receivedDate: addDays(-58), status: 'RECEIVED' },
    { project: gallery._id, name: 'Drawings', amountCents: toCents(6000), dueDate: addDays(-15), receivedDate: addDays(-10), status: 'RECEIVED' },
    { project: gallery._id, name: 'Closeout', amountCents: toCents(3000), dueDate: addDays(12), status: 'EXPECTED' },
    { project: villa._id, name: 'Deposit', amountCents: toCents(12000), dueDate: addDays(-12), receivedDate: addDays(-8), status: 'RECEIVED' },
    { project: villa._id, name: 'Concept approval', amountCents: toCents(12000), dueDate: addDays(38), status: 'EXPECTED' },
    { project: villa._id, name: 'Final concept', amountCents: toCents(12000), dueDate: addDays(86), status: 'EXPECTED' },
    { project: courtyard._id, name: 'Kickoff payment', amountCents: toCents(8000), dueDate: addDays(52), status: 'EXPECTED' },
    { project: courtyard._id, name: 'Permit submission', amountCents: toCents(7000), dueDate: addDays(94), status: 'EXPECTED' },
    { project: courtyard._id, name: 'Final payment', amountCents: toCents(7000), dueDate: addDays(125), status: 'EXPECTED' },
    { project: completed._id, name: 'Deposit', amountCents: toCents(6000), dueDate: addDays(-110), receivedDate: addDays(-108), status: 'RECEIVED' },
    { project: completed._id, name: 'Final', amountCents: toCents(6000), dueDate: addDays(-25), receivedDate: addDays(-22), status: 'RECEIVED' },
  ]);

  console.log('Seed complete');
  console.log('Demo login: admin@nextudio.local / Nextudio123!');
};

runSeed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
