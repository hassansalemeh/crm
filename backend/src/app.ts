import express from 'express';
import cors from 'cors';
import { authenticate, requireAdmin, requireManagement } from './middleware/auth';
import { errorHandler, notFound } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { cashTransactionRoutes } from './routes/cashTransactionRoutes';
import { clientRoutes } from './routes/clientRoutes';
import { dashboardRoutes } from './routes/dashboardRoutes';
import { employeeRoutes } from './routes/employeeRoutes';
import { estimateRoutes } from './routes/estimateRoutes';
import { expenseRoutes } from './routes/expenseRoutes';
import { invoiceRoutes } from './routes/invoiceRoutes';
import { paymentRoutes } from './routes/paymentRoutes';
import { projectRoutes } from './routes/projectRoutes';
import { settingsRoutes } from './routes/settingsRoutes';
import { setupRoutes } from './routes/setupRoutes';
import { taskRoutes } from './routes/taskRoutes';
import { timeRoutes } from './routes/timeRoutes';

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  }),
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Nextudio Control API is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/cash-transactions', authenticate, requireManagement, cashTransactionRoutes);
app.use('/api/clients', authenticate, requireManagement, clientRoutes);
app.use('/api/dashboard', authenticate, requireManagement, dashboardRoutes);
app.use('/api/employees', authenticate, requireManagement, employeeRoutes);
app.use('/api/estimates', authenticate, requireManagement, estimateRoutes);
app.use('/api/expenses', authenticate, requireManagement, expenseRoutes);
app.use('/api/invoices', authenticate, requireManagement, invoiceRoutes);
app.use('/api/projects', authenticate, requireManagement, projectRoutes);
app.use('/api/payments', authenticate, requireManagement, paymentRoutes);
app.use('/api/settings', authenticate, requireManagement, settingsRoutes);
app.use('/api/setup', authenticate, requireAdmin, setupRoutes);
app.use('/api/tasks', authenticate, taskRoutes);
app.use('/api/time', authenticate, timeRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
