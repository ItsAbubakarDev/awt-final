import { Router } from 'express';
import { schemas } from '../validators.js';
import { badRequest, notFound } from '../errors.js';
import { toUser } from '../mappers.js';

/** Admin only: manage users and roles. */
export function usersRouter({ db, cache }) {
  const r = Router();

  r.get('/', (_req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY role, name').all();
    res.json({ data: rows.map(toUser), count: rows.length });
  });

  r.patch('/:id/role', (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const { role } = schemas.roleUpdate.parse(req.body);
    if (id === req.user.id) throw badRequest('Admins cannot change their own role');
    const info = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    if (info.changes === 0) throw notFound('User');
    res.json({ data: toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
  });

  r.get('/cache-stats', (_req, res) => res.json({ data: cache.snapshot() }));

  return r;
}
