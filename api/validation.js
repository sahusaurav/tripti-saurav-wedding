const { z } = require('zod');

const eventSlugs = ['mehendi', 'haldi', 'sangeet', 'phere', 'reception'];
const optionalText = (max) => z.string().trim().max(max).default('');

const rsvpSchema = z.object({
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(3).max(120),
  side: z.enum(['BRIDE', 'GROOM', 'MUTUAL']).default('MUTUAL'),
  status: z.enum(['YES', 'TENTATIVE', 'NO']),
  tentativeConfirmBy: z.string().date().nullable().optional(),
  headcount: z.number().int().min(1).max(10),
  plusOneNames: z.array(z.string().trim().min(1).max(100)).max(9).default([]),
  events: z.array(z.enum(eventSlugs)).max(eventSlugs.length).default([]),
  notes: optionalText(1000),
  travel: z.object({
    mode: z.enum(['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'LOCAL']).optional(),
    hub: z.enum(['RPR', 'RJN', 'OTHER']).optional(),
    arrivalAt: z.string().datetime({ offset: true }).nullable().optional(),
    carrierNumber: optionalText(80)
  }).strict().default({}),
}).strict().superRefine((value, ctx) => {
  if (value.status === 'TENTATIVE' && !value.tentativeConfirmBy) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tentativeConfirmBy'], message: 'A tentative RSVP needs a confirmation date.' });
  }
  if (value.status !== 'TENTATIVE' && value.tentativeConfirmBy) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tentativeConfirmBy'], message: 'Only tentative RSVPs can have a confirmation date.' });
  }
  if (value.plusOneNames.length > value.headcount - 1) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['plusOneNames'], message: 'There cannot be more named guests than additional attendees.' });
  }
});

module.exports = { eventSlugs, rsvpSchema };
