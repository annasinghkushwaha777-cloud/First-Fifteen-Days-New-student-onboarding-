import { z } from 'zod';

export const DOCUMENT_CATEGORIES = ['GOV_ID', 'TRANSCRIPT', 'FEE_RECEIPT'] as const;

export const uploadDocumentSchema = z.object({
  documentCategory: z.enum(DOCUMENT_CATEGORIES),
});

export type UploadDocumentDto = z.infer<typeof uploadDocumentSchema>;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];
