import { DocumentCounter } from '../models/DocumentCounter';

const PREFIXES = { ESTIMATE: 'EST', INVOICE: 'INV' } as const;

/** Atomically reserves the next sequential number for a document type. Safe under concurrent creates. */
export const getNextDocumentNumber = async (key: keyof typeof PREFIXES): Promise<string> => {
  const counter = await DocumentCounter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );

  return `${PREFIXES[key]}-${String(counter.seq).padStart(4, '0')}`;
};
