import { Router } from 'express';
import { createClient, getClient, listClients, updateClient } from '../controllers/clientController';

export const clientRoutes = Router();

clientRoutes.get('/', listClients);
clientRoutes.post('/', createClient);
clientRoutes.get('/:id', getClient);
clientRoutes.patch('/:id', updateClient);
