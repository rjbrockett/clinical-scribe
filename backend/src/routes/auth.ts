import { Router, Request, Response } from 'express';
import * as bcrypt from 'bcryptjs';
import { queryOne, query } from '../db/pool';
import { signToken, verifyJWT } from '../middleware/auth';
import { User } from '../types';

const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password required' });
    return;
  }

  const user = await queryOne<User & { password_hash: string }>(
    'SELECT * FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  if (!user.is_active) {
    res.status(403).json({ error: 'Account has been deactivated. Contact your administrator.' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role });

  // Log the login
  await query(
    'INSERT INTO audit_log (user_id, action, payload) VALUES ($1, $2, $3)',
    [user.id, 'login', JSON.stringify({ email: user.email })]
  );

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      specialty: user.specialty,
    },
  });
});

router.post('/logout', verifyJWT, async (req: Request, res: Response) => {
  await query(
    'INSERT INTO audit_log (user_id, action) VALUES ($1, $2)',
    [req.user!.userId, 'logout']
  );
  res.json({ message: 'Logged out' });
});

router.get('/me', verifyJWT, async (req: Request, res: Response) => {
  const user = await queryOne<User>(
    'SELECT id, email, full_name, role, specialty, is_active FROM users WHERE id = $1',
    [req.user!.userId]
  );
  
  if (!user || !user.is_active) {
    res.status(401).json({ error: 'Account not found or deactivated' });
    return;
  }
  
  res.json({ user });
});

export default router;
