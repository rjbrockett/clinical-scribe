import { Router, Request, Response } from 'express';
import { query } from '../db/pool';
import { verifyJWT } from '../middleware/auth';
import { Template } from '../types';

const router = Router();
router.use(verifyJWT);

// Public templates list (for providers to select)
router.get('/', async (req: Request, res: Response) => {
  const templates = await query<Template>(
    'SELECT id, name, description, encounter_type, updated_at FROM templates WHERE is_active = true ORDER BY name'
  );
  res.json({ templates });
});

router.get('/:id', async (req: Request, res: Response) => {
  const templates = await query<Template>(
    'SELECT * FROM templates WHERE id = $1 AND is_active = true',
    [req.params.id]
  );
  if (!templates[0]) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }
  res.json({ template: templates[0] });
});

export default router;
