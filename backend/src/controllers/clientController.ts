import * as clientService from '../services/clientService';
import { asyncHandler } from '../utils/errors';
import { optionalString, requireObjectId, requireString } from '../utils/validation';

export const listClients = asyncHandler(async (_req, res) => {
  const clients = await clientService.listClients();
  res.json({ status: 'success', data: { clients } });
});

export const getClient = asyncHandler(async (req, res) => {
  const client = await clientService.getClient(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { client } });
});

export const createClient = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const client = await clientService.createClient({
    name: requireString(body.name, 'name'),
    contactName: optionalString(body.contactName),
    email: optionalString(body.email),
    phone: optionalString(body.phone),
    notes: optionalString(body.notes),
  });
  res.status(201).json({ status: 'success', data: { client } });
});

export const updateClient = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const client = await clientService.updateClient(requireObjectId(req.params.id), {
    name: body.name !== undefined ? requireString(body.name, 'name') : undefined,
    contactName: optionalString(body.contactName),
    email: optionalString(body.email),
    phone: optionalString(body.phone),
    notes: optionalString(body.notes),
  });
  res.json({ status: 'success', data: { client } });
});
