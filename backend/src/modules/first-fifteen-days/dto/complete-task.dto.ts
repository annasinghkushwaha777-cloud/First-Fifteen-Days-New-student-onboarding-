import { z } from 'zod';

export const completeTaskSchema = z.object({
  status: z.enum(['COMPLETED', 'IN_PROGRESS']).default('COMPLETED'),
  submissionData: z.record(z.unknown()).default({}),
});

export type CompleteTaskDto = z.infer<typeof completeTaskSchema>;
