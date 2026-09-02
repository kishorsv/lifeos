import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { handleCopilotMessage } from '../ai/copilot.js';
import { executeAction } from '../ai/actions.js';
import { computeLifeScore, nextBestActions } from '../ai/brain.js';
import { weeklyReview, goalBlueprint, whatIf } from '../ai/insights.js';
import { replanSuggestions, planDay } from '../ai/planner.js';
import { aiChatSchema, planDaySchema, blueprintSchema, whatIfSchema } from '../schemas/v3.js';
import { z } from 'zod';

const router = Router();
router.use(authenticate);
router.use(aiLimiter);

/** Client confirms a proposed copilot action. */
const actionSchema = z.object({
  type: z.string().min(1),
  params: z.record(z.unknown()).optional(),
});

router.post(
  '/chat',
  validate(aiChatSchema),
  asyncHandler(async (req, res) => {
    const reply = await handleCopilotMessage(req.user!.id, req.body.message);
    res.json(reply);
  }),
);

router.post(
  '/actions',
  validate(actionSchema),
  asyncHandler(async (req, res) => {
    const result = await executeAction(req.user!.id, {
      type: req.body.type,
      params: req.body.params ?? {},
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    res.json(result);
  }),
);

router.get(
  '/life-score',
  asyncHandler(async (req, res) => {
    res.json(await computeLifeScore(req.user!.id));
  }),
);

router.get(
  '/next-best',
  asyncHandler(async (req, res) => {
    res.json({ actions: await nextBestActions(req.user!.id) });
  }),
);

router.get(
  '/weekly-review',
  asyncHandler(async (req, res) => {
    res.json(await weeklyReview(req.user!.id));
  }),
);

router.get(
  '/replan',
  asyncHandler(async (req, res) => {
    res.json(await replanSuggestions(req.user!.id));
  }),
);

router.post(
  '/plan-day',
  validate(planDaySchema),
  asyncHandler(async (req, res) => {
    res.json(await planDay(req.user!.id, req.body.date));
  }),
);

router.post('/blueprint', validate(blueprintSchema), (req, res) => {
  res.json(goalBlueprint(req.body.title, req.body.days, req.body.category));
});

router.post(
  '/what-if',
  validate(whatIfSchema),
  asyncHandler(async (req, res) => {
    res.json(await whatIf(req.user!.id, req.body.scenario));
  }),
);

export default router;