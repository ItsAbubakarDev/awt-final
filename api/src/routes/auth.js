import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { schemas } from '../validators.js';
import { signToken, authenticate } from '../middleware/auth.js';
import { conflict, unauthorized, notFound } from '../errors.js';
import { toUser } from '../mappers.js';

export function authRouter({ db }) {
  const r = Router();

  // Public self-registration always creates a STUDENT. Staff/admin are promoted by an admin.
  r.post('/register', (req, res) => {
    const body = schemas.register.parse(req.body);
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(body.email);
    if (exists) throw conflict('EMAIL_TAKEN', 'An account with this email already exists');
    const hash = bcrypt.hashSync(body.password, 10);
    const info = db
      .prepare("INSERT INTO users (name,email,password_hash,role,reg_no) VALUES (?,?,?,'student',?)")
      .run(body.name, body.email, hash, body.regNo ?? null);
    const user = toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid));
    res.status(201).location(`/api/users/${user.id}`).json({ token: signToken(user), user });
  });

  r.post('/login', (req, res) => {
    const body = schemas.login.parse(req.body);
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(body.email);
    if (!row || !bcrypt.compareSync(body.password, row.password_hash)) throw unauthorized('Invalid email or password');
    const user = toUser(row);
    res.json({ token: signToken(user), user });
  });

  // v1 contract: { username, password } -> { accessToken, user }. Accepts a username or an email.
  r.post('/v1-login', (req, res) => {
    const body = schemas.loginV1.parse(req.body);
    const row = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(body.username, body.username);
    if (!row || !bcrypt.compareSync(body.password, row.password_hash)) throw unauthorized('Invalid username or password');
    const user = toUser(row);
    res.json({ accessToken: signToken(user), user });
  });

  // v1 sign-up: { name, username, email, password, regNo? } -> 201 { accessToken, user }. Role is always student.
  r.post('/v1-register', (req, res) => {
    const body = schemas.registerV1.parse(req.body);
    if (db.prepare('SELECT id FROM users WHERE username = ?').get(body.username)) throw conflict('USERNAME_TAKEN', 'That username is already taken');
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(body.email)) throw conflict('EMAIL_TAKEN', 'An account with this email already exists');
    const hash = bcrypt.hashSync(body.password, 10);
    const info = db
      .prepare("INSERT INTO users (name,username,email,password_hash,role,reg_no) VALUES (?,?,?,?,'student',?)")
      .run(body.name, body.username, body.email, hash, body.regNo ?? null);
    const user = toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid));
    res.status(201).json({ accessToken: signToken(user), user });
  });

  r.get('/me', authenticate, (req, res) => {
    const user = toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id));
    if (!user) throw notFound('User');
    res.json({ user });
  });

  return r;
}
