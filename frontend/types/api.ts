export type ApiResponse<T> = {
  status: "success";
  data: T;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "OWNER" | "EMPLOYEE";
  employeeId?: string;
};

export type Employee = {
  _id: string;
  name: string;
  position: string;
  monthlySalaryCents: number;
  isActive: boolean;
  hasLogin?: boolean;
  loginEmail?: string;
};

export type Expense = {
  _id: string;
  name: string;
  category: string;
  amountCents: number;
  type: "RECURRING" | "ONE_TIME";
  date: string;
  isRecurring: boolean;
  isActive: boolean;
};

export type Payment = {
  _id: string;
  project: string | { _id: string; name: string; clientName: string; status?: string };
  name: string;
  amountCents: number;
  dueDate: string;
  receivedDate?: string;
  status: "EXPECTED" | "RECEIVED" | "OVERDUE" | "CANCELLED";
  receivedBeforeOpeningBalanceDate?: boolean;
};

export type CashTransaction = {
  _id: string;
  type: "INFLOW" | "OUTFLOW";
  category: "CLIENT_PAYMENT" | "EXPENSE_PAYMENT" | "OWNER_DISTRIBUTION" | "OTHER";
  amountCents: number;
  date: string;
  description: string;
  paymentId?: string | Pick<Payment, "_id" | "name" | "amountCents" | "status" | "dueDate" | "receivedDate">;
  expenseId?: string | Pick<Expense, "_id" | "name" | "amountCents" | "category">;
  projectId?: string | { _id: string; name: string; clientName: string };
};

export type ProjectMetrics = {
  totalFeeCents: number;
  totalReceivedCents: number;
  remainingClientBalanceCents: number;
  paymentProgressPercentage: number;
  estimatedRemainingCostCents: number;
};

export type Project = {
  _id: string;
  id?: string;
  name: string;
  clientName: string;
  description?: string;
  totalFeeCents: number;
  status: "WAITING_PAYMENT" | "PLANNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
  startDate?: string;
  expectedEndDate?: string;
  actualEndDate?: string;
  estimatedDurationWeeks: number;
  estimatedRemainingCostCents: number;
  assignedEmployees: Array<{
    employee: Employee | string;
    allocationPercentage: number;
  }>;
  metrics: ProjectMetrics;
  payments?: Payment[];
  waitingForFirstPayment?: boolean;
};

export type ForecastMonth = {
  month: string;
  periodStart: string;
  periodEnd: string;
  coveredDays: number;
  expectedCollectionsCents: number;
  operatingExpensesCents: number;
  netMovementCents: number;
  status: "HEALTHY" | "AT_RISK";
};

export type DashboardSummary = {
  openingCashBalanceCents: number;
  totalCashInflowsCents: number;
  totalCashOutflowsCents: number;
  currentCashCents: number;
  dataMode: "DEMO" | "REAL";
  reserveMonths: number;
  ownerCount: number;
  activeProjects: number;
  monthlyPayrollCents: number;
  monthlyRecurringExpensesCents: number;
  monthlyOverheadCents: number;
  expectedPaymentsNext30DaysCents: number;
  expectedPaymentsNext90DaysCents: number;
  expected90DayCollectionsCents: number;
  forecastStartDate: string;
  forecastEndDate: string;
  forecastExpenseAssumption: string;
  forecastOperatingExpensesCents: number;
  expected90DayNetCashCents: number;
  projectedCashCents: number;
  operatingReserveCents: number;
  committedProjectCostsCents: number;
  protectedMoneyCents: number;
  safeOwnerDistributionCents: number;
  safeDistributionPerOwnerCents: number;
  forecast: ForecastMonth[];
  overduePayments: Payment[];
  cashTransactions: CashTransaction[];
  taskSummary: TaskSummary;
};

export type CompanySettings = {
  _id: string;
  openingCashBalanceCents: number;
  openingBalanceDate?: string;
  reserveMonths: number;
  ownerCount: number;
  standardMonthlyWorkingHours: number;
  dataMode: "DEMO" | "REAL";
  setupDataClearedAt?: string;
  setupCompletedAt?: string;
};

export type WorkProject = {
  _id: string;
  name: string;
  clientName: string;
  status: Project["status"];
};

export type TimeEntry = {
  _id: string;
  employee: string | { _id: string; name: string; position: string };
  project: string | { _id: string; name: string; clientName: string };
  task?: string | { _id: string; title: string; priority?: TaskPriority; dueDate?: string };
  startedAt: string;
  endedAt?: string;
  durationMinutes?: number;
  description?: string;
  note?: string;
  source: "TIMER" | "MANUAL";
  createdAt: string;
};

export type TaskPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type Task = {
  _id: string;
  project: string | { _id: string; name: string; clientName: string; status?: Project["status"] };
  assignedEmployee: string | { _id: string; name: string; position: string };
  title: string;
  description?: string;
  startDate?: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedMinutes?: number;
  createdAt: string;
};

export type TaskSummary = {
  active: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
};

export type MyTaskAnalytics = {
  tasksInProgress: number;
  tasksOverdue: number;
  tasksCompletedThisMonth: number;
};

export type ProjectTaskPerformance = {
  taskId: string;
  title: string;
  assignedEmployeeName?: string;
  status: TaskStatus;
  estimatedMinutes?: number;
  actualMinutes: number;
  varianceMinutes?: number;
  variancePercentage?: number;
};

export type MyProjectSummaryRow = {
  projectId: string;
  projectName: string;
  totalMinutes: number;
  percentage: number;
};

export type MyTaskSummaryRow = {
  taskId: string;
  title: string;
  status?: TaskStatus;
  estimatedMinutes?: number;
  actualMinutes: number;
};

export type ProjectTeamMember = {
  employeeId: string;
  name: string;
  position: string;
  plannedAllocationPercentage: number;
  trackedMinutes: number;
  actualContributionPercentage: number;
  hourlyCostCents: number;
  laborCostCents: number;
};

export type ProjectTimeSummary = {
  team: ProjectTeamMember[];
  totalTrackedMinutes: number;
  totalLaborCostCents: number;
};

export type ProjectExpense = {
  _id: string;
  project: string;
  name: string;
  category: "EXTERNAL_RENDERING" | "PRINTING" | "TRANSPORT" | "CONSULTANT" | "MATERIALS" | "OTHER";
  amountCents: number;
  date: string;
  description?: string;
};

export type ProjectProfitability = {
  feeCents: number;
  collectedCents: number;
  totalTrackedMinutes: number;
  totalLaborCostCents: number;
  directExpensesCents: number;
  directExpenses: ProjectExpense[];
  projectContributionCents: number;
  contributionMarginPercentage: number;
  team: ProjectTeamMember[];
};

export type ProjectProfitabilitySummary = {
  projectId: string;
  name: string;
  clientName: string;
  status: Project["status"];
  feeCents: number;
  totalTrackedMinutes: number;
  totalLaborCostCents: number;
  directExpensesCents: number;
  projectContributionCents: number;
  contributionMarginPercentage: number;
};

export type SetupReview = {
  openingCashBalanceCents: number;
  openingBalanceDate?: string;
  reserveMonths: number;
  ownerCount: number;
  payrollCents: number;
  recurringOverheadCents: number;
  monthlyOverheadCents: number;
  activeProjects: number;
  collectedPaymentsCents: number;
  expectedPaymentsCents: number;
  overduePaymentsCents: number;
  operatingReserveCents: number;
  committedProjectCostsCents: number;
};

export type Client = {
  _id: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  notes?: string;
};

export type DocumentLineItem = {
  code?: string;
  title: string;
  description?: string;
  quantity: number;
  unitPriceCents: number;
};

export type PricedLineItem = DocumentLineItem & { amountCents: number };

export type DocumentTotals = {
  lineItems: PricedLineItem[];
  subtotalCents: number;
  discountPercentage: number;
  discountCents: number;
  totalCents: number;
};

export type EstimateStatus = "DRAFT" | "SENT" | "NEGOTIATING" | "ACCEPTED" | "REJECTED" | "EXPIRED";

export type PaymentMilestoneInput = {
  name: string;
  amountCents: number;
  dueDate: string;
};

export type Estimate = {
  _id: string;
  number: string;
  client: string | Client;
  projectName: string;
  lineItems: DocumentLineItem[];
  paymentMilestones: PaymentMilestoneInput[];
  discountPercentage: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  validUntil?: string;
  status: EstimateStatus;
  invoiceId?: string;
  sentAt?: string;
  acceptedAt?: string;
  rejectedAt?: string;
  createdAt: string;
};

export type InvoiceStatus = "DRAFT" | "SENT" | "CANCELLED";
export type InvoicePaymentStatus = "DRAFT" | "SENT" | "CANCELLED" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";

export type Invoice = {
  _id: string;
  number: string;
  client: string | Client;
  estimateId?: string;
  project?: string | { _id: string; name: string; status: Project["status"] };
  projectName: string;
  lineItems: DocumentLineItem[];
  discountPercentage: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  invoiceDate: string;
  dueDate?: string;
  status: InvoiceStatus;
  createdAt: string;
};
