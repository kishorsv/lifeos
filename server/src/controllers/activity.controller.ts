import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRecentActivity } from '../models/activity.model.js';

export const getActivity = asyncHandler(async (req: Request, res: Response) => {
  const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? '30'), 10) || 30, 1), 100);
  const rows = await getRecentActivity(req.user!.id, limit);
  res.json({ activity: rows });
});