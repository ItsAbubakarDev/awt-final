import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import { openDatabase } from '../src/db.js';
import { seed, DEMO_PASSWORD } from '../src/seed.js';
import { TTLCache } from '../src/cache.js';
import { createApp } from '../src/app.js';
import { createRealtime } from '../src/realtime.js';

let server, app, base, db;
const tokens = {};
const users = {};

before(async () => {
  db = openDatabase(':memory:');
  seed(db);
  const events = {};
  app = createApp({ db, cache: new TTLCache({ ttlSeconds: 60 }), events, logger: false });
  server = http.createServer(app);
  Object.assign(events, createRealtime(server));
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  for (const [k, email] of Object.entries({ admin: 'admin@cui.edu.pk', staff: 'staff@cui.edu.pk', student: 'fa23-bcs-054@cui.edu.pk', other: 'fa23-bcs-010@cui.edu.pk' })) {
    const res = await request(app).post('/api/auth/login').send({ email, password: DEMO_PASSWORD });
    tokens[k] = res.body.token;
    users[k] = res.body.user;
  }
});

after(async () => {
  server.io?.close?.();
  await new Promise((r) => server.close(r));
  db.close();
});

const as = (who) => ({ Authorization: `Bearer ${tokens[who]}` });

test('401 without a token', async () => {
  await request(app).get('/api/equipment').expect(401);
});

test('catalogue is cached: MISS then HIT, and ETag gives 304', async () => {
  const first = await request(app).get('/api/equipment').set(as('student')).expect(200);
  assert.equal(first.headers['x-cache'], 'MISS');
  const second = await request(app).get('/api/equipment').set(as('student')).expect(200);
  assert.equal(second.headers['x-cache'], 'HIT');
  await request(app).get('/api/equipment').set(as('student')).set('If-None-Match', second.headers.etag).expect(304);
});

test('students can only read equipment (403 on create)', async () => {
  await request(app).post('/api/equipment').set(as('student')).send({ name: 'Hack', totalQuantity: 1 }).expect(403);
});

test('staff full CRUD on equipment', async () => {
  const c = await request(app).post('/api/equipment').set(as('staff')).send({ name: 'Test Probe', category: 'Tools', totalQuantity: 4 }).expect(201);
  const id = c.body.data.id;
  const u = await request(app).patch(`/api/equipment/${id}`).set(as('staff')).send({ totalQuantity: 6 }).expect(200);
  assert.equal(u.body.data.availableQuantity, 6);
  await request(app).delete(`/api/equipment/${id}`).set(as('staff')).expect(204);
  await request(app).get(`/api/equipment/${id}`).set(as('staff')).expect(404);
});

test('loan lifecycle, 409 when not enough units, and real-time scoping', async () => {
  const eq = (await request(app).get('/api/equipment').set(as('student'))).body.data.find((e) => e.name.startsWith('VR Headset'));
  assert.equal(eq.availableQuantity, 2);

  const connect = (who) => new Promise((resolve, reject) => {
    const s = ioClient(base, { auth: { token: tokens[who] }, transports: ['websocket'] });
    s.on('session:ready', () => resolve(s));
    s.on('connect_error', reject);
  });
  const [studentSock, otherSock, staffSock] = await Promise.all([connect('student'), connect('other'), connect('staff')]);
  const got = { student: [], other: [], staff: [] };
  for (const [k, s] of Object.entries({ student: studentSock, other: otherSock, staff: staffSock })) s.onAny((ev, p) => got[k].push(ev));

  // student borrows 2 -> success
  const loan = (await request(app).post('/api/loans').set(as('student')).send({ equipmentId: eq.id, quantity: 2, purpose: 'FYP demo' }).expect(201)).body.data;
  assert.equal(loan.status, 'pending');

  // other student wants 1 -> 409 Not enough units left
  const c = await request(app).post('/api/loans').set(as('other')).send({ equipmentId: eq.id, quantity: 1 }).expect(409);
  assert.equal(c.body.error.code, 'NOT_ENOUGH_UNITS');
  assert.match(c.body.error.message, /Not enough units left/);

  // other student cannot see or cancel the first student's loan
  await request(app).get(`/api/loans/${loan.id}`).set(as('other')).expect(404);
  await request(app).patch(`/api/loans/${loan.id}/status`).set(as('other')).send({ status: 'cancelled' }).expect(404);
  // student cannot confirm their own loan
  await request(app).patch(`/api/loans/${loan.id}/status`).set(as('student')).send({ status: 'confirmed' }).expect(403);

  // staff: nested list + list all
  const nested = await request(app).get(`/api/equipment/${eq.id}/loans`).set(as('staff')).expect(200);
  assert.equal(nested.body.count, 1);
  await request(app).get(`/api/equipment/${eq.id}/loans`).set(as('student')).expect(403);
  const mine = await request(app).get('/api/loans').set(as('other')).expect(200);
  assert.equal(mine.body.count, 0);

  // forward-only: pending -> completed is not allowed
  await request(app).patch(`/api/loans/${loan.id}/status`).set(as('staff')).send({ status: 'completed' }).expect(409);
  await request(app).patch(`/api/loans/${loan.id}/status`).set(as('staff')).send({ status: 'confirmed' }).expect(200);
  const done = await request(app).patch(`/api/loans/${loan.id}/status`).set(as('staff')).send({ status: 'completed' }).expect(200);
  assert.equal(done.body.data.status, 'completed');
  // cannot go backwards
  await request(app).patch(`/api/loans/${loan.id}/status`).set(as('staff')).send({ status: 'confirmed' }).expect(409);

  const after = (await request(app).get(`/api/equipment/${eq.id}`).set(as('student'))).body.data;
  assert.equal(after.availableQuantity, 2);

  await new Promise((r) => setTimeout(r, 150));
  assert.ok(got.student.includes('loan:created') && got.student.includes('loan:updated'), 'owner receives own loan events');
  assert.ok(!got.other.includes('loan:created') && !got.other.includes('loan:updated'), 'other student receives NO loan events');
  assert.ok(got.staff.includes('loan:created'), 'staff receives all loan events');
  for (const k of ['student', 'other', 'staff']) assert.ok(got[k].includes('availability:changed'), `${k} sees availability:changed`);
  [studentSock, otherSock, staffSock].forEach((s) => s.close());
});

test('admin-only user management', async () => {
  await request(app).get('/api/users').set(as('staff')).expect(403);
  const r = await request(app).get('/api/users').set(as('admin')).expect(200);
  assert.ok(r.body.count >= 4);
});

// ---------------- Final-term v1 contract ----------------
test('v1: login with username returns accessToken and role', async () => {
  const s = await request(app).post('/api/v1/auth/login').send({ username: 'student1', password: 'pass1234' }).expect(200);
  assert.ok(s.body.accessToken);
  assert.equal(s.body.user.role, 'student');
  const st = await request(app).post('/api/v1/auth/login').send({ username: 'staff1', password: 'pass1234' }).expect(200);
  assert.equal(st.body.user.role, 'staff');
  await request(app).post('/api/v1/auth/login').send({ username: 'student1', password: 'wrong' }).expect(401);
});

test('v1: resources are public and paginated with q', async () => {
  const r = await request(app).get('/api/v1/resources?page=1&limit=3').expect(200);
  assert.equal(r.body.data.length, 3);
  assert.deepEqual(Object.keys(r.body.meta).sort(), ['limit', 'page', 'total', 'totalPages']);
  assert.equal(r.body.meta.totalPages, Math.ceil(r.body.meta.total / 3));
  const s = await request(app).get('/api/v1/resources?q=arduino').expect(200);
  assert.ok(s.body.data.some((e) => e.name === 'Arduino Uno R3 Kit'));
  await request(app).get('/api/v1/resources/99999').expect(404);
});

test('v1: bookings 201 / 409 / 422, mine, and staff-only status', async () => {
  const login = async (u) => (await request(app).post('/api/v1/auth/login').send({ username: u, password: 'pass1234' })).body.accessToken;
  const student = await login('student1');
  const staff = await login('staff1');
  const eq = (await request(app).get('/api/v1/resources?q=Oscilloscope')).body.data[0];
  const b = await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student}`).send({ equipmentId: eq.id, quantity: 1 }).expect(201);
  const c = await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student}`).send({ equipmentId: eq.id, quantity: 99 }).expect(409);
  assert.match(c.body.error.message, /Not enough units left/);
  await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student}`).send({ quantity: 1 }).expect(422);
  await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${staff}`).send({ equipmentId: eq.id, quantity: 1 }).expect(403);
  const mine = await request(app).get('/api/v1/bookings/mine').set('Authorization', `Bearer ${student}`).expect(200);
  assert.ok(mine.body.data.some((l) => l.id === b.body.data.id));
  await request(app).patch(`/api/v1/bookings/${b.body.data.id}/status`).set('Authorization', `Bearer ${staff}`).send({ status: 'confirmed' }).expect(200);
});

test('v1: sign-up creates a student, rejects duplicates and bad input', async () => {
  const body = { name: 'New Student', username: 'newstudent', email: 'new@cui.edu.pk', password: 'secret123', regNo: 'fa23-bcs-099' };
  const r = await request(app).post('/api/v1/auth/register').send(body).expect(201);
  assert.ok(r.body.accessToken);
  assert.equal(r.body.user.role, 'student');
  assert.equal(r.body.user.regNo, 'FA23-BCS-099');
  await request(app).post('/api/v1/auth/register').send(body).expect(409);
  await request(app).post('/api/v1/auth/register').send({ ...body, username: 'other', email: 'x@y.z', password: 'short' }).expect(422);
  await request(app).post('/api/v1/auth/login').send({ username: 'newstudent', password: 'secret123' }).expect(200);
});

test('v1: categories list with counts', async () => {
  const r = await request(app).get('/api/v1/resources/categories').expect(200);
  assert.ok(r.body.data.some((c) => c.category === 'Microcontrollers' && c.count === 3));
});
