import { Client } from '../models/Client';
import { AppError } from '../utils/errors';

export const listClients = () => Client.find().sort({ name: 1 });

export const getClient = async (id: string) => {
  const client = await Client.findById(id);
  if (!client) throw new AppError('Client not found', 404);
  return client;
};

export const createClient = (input: { name: string; contactName?: string; email?: string; phone?: string; notes?: string }) =>
  Client.create(input);

export const updateClient = async (
  id: string,
  update: Partial<{ name: string; contactName?: string; email?: string; phone?: string; notes?: string }>,
) => {
  const client = await Client.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!client) throw new AppError('Client not found', 404);
  return client;
};
