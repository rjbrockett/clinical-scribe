import { Router, Request, Response } from 'express';
import { verifyJWT } from '../middleware/auth';
import { searchICD10, ICD10_CODES } from '../services/icd10';

const router = Router();
router.use(verifyJWT);

router.get('/search', (req: Request, res: Response) => {
  const { q, limit } = req.query;
  if (!q || typeof q !== 'string') {
    res.json({ results: [] });
    return;
  }
  const results = searchICD10(q, parseInt(limit as string) || 10);
  res.json({ results });
});

router.get('/categories', (req: Request, res: Response) => {
  const categories = [...new Set(ICD10_CODES.map(c => c.category).filter(Boolean))];
  res.json({ categories });
});

export default router;
