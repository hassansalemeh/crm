import { Router } from 'express';
import {
  createEmployee,
  createEmployeeLogin,
  deleteEmployee,
  getEmployee,
  getEmployeeLoginStatus,
  listEmployees,
  resetEmployeeLoginPassword,
  updateEmployee,
} from '../controllers/employeeController';

export const employeeRoutes = Router();

employeeRoutes.get('/', listEmployees);
employeeRoutes.post('/', createEmployee);
employeeRoutes.get('/:id', getEmployee);
employeeRoutes.patch('/:id', updateEmployee);
employeeRoutes.delete('/:id', deleteEmployee);
employeeRoutes.get('/:id/login', getEmployeeLoginStatus);
employeeRoutes.post('/:id/login', createEmployeeLogin);
employeeRoutes.patch('/:id/login', resetEmployeeLoginPassword);
