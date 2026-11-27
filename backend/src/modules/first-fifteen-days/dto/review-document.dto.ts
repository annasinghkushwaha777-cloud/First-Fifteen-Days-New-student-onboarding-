import { z } from 'zod';

export const reviewDocumentSchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED']),
    rejectionReason: z.string().trim().optional(),
  })
  .superRefine((val, ctx) => {
    // BR-09: Rejection requires non-empty rejectionReason >= 10 chars
    if (val.decision === 'REJECTED') {
      if (!val.rejectionReason || val.rejectionReason.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rejectionReason'],
          message:
            'Rejection reason is required and must be at least 10 characters.',
        });
      }
    }
  });

export type ReviewDocumentDto = z.infer<typeof reviewDocumentSchema>;

export const adminOverrideSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Override audit reason must be at least 10 characters.'),
});

export type AdminOverrideDto = z.infer<typeof adminOverrideSchema>;
