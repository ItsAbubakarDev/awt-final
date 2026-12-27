import { Router } from 'express';
import { schemas } from '../validators.js';
import { authorize } from '../middleware/auth.js';
import { conflict, forbidden, notFound } from '../errors.js';
import { toEquipment, toLoan, LOAN_SELECT } from '../mappers.js';
import { LOAN_TRANSITIONS } from '../config.js';

/** Resource B: Loan. Students create + read/cancel their own. Staff list all and move them forward. */
export function loansRouter({ db, cache, events }) {
  const r = Router();
  const isStaff = (u) => u.role === 'staff' || u.role === 'admin';
  const findLoan = (id) => toLoan(db.prepare(`${LOAN_SELECT} WHERE l.id = ?`).get(id));
  const findEquipment = (id) => toEquipment(db.prepare('SELECT * FROM equipment WHERE id = ?').get(id));

  // Students only: borrow units. Units are reserved atomically at creation (status = pending).
  r.post('/', authorize('student'), (req, res) => {
    const b = schemas.loanCreate.parse(req.body);

    const loanId = db.transaction(() => {
      const eq = db.prepare('SELECT id, available_quantity FROM equipment WHERE id = ?').get(b.equipmentId);
      if (!eq) throw notFound('Equipment');
      // Atomic conditional decrement: succeeds only if enough units are left -> no overbooking under concurrency.
      const upd = db
        .prepare(`UPDATE equipment SET available_quantity = available_quantity - @q, updated_at = datetime('now')
                  WHERE id = @id AND available_quantity >= @q`)
        .run({ q: b.quantity, id: b.equipmentId });
      if (upd.changes === 0) {
        throw conflict('NOT_ENOUGH_UNITS', `Not enough units left: requested ${b.quantity}, only ${eq.available_quantity} available`, {
          requested: b.quantity,
          available: eq.available_quantity,
        });
      }
      return db
        .prepare(`INSERT INTO loans (equipment_id, student_id, quantity, purpose, due_date) VALUES (?,?,?,?,?)`)
        .run(b.equipmentId, req.user.id, b.quantity, b.purpose, b.dueDate ?? null).lastInsertRowid;
    })();

    cache.invalidatePrefix('equipment:');
    const loan = findLoan(loanId);
    events.loanCreated(loan);
    events.availabilityChanged(findEquipment(b.equipmentId), 'loan.created');
    res.status(201).location(`/api/loans/${loan.id}`).json({ data: loan });
  });

  // Staff/admin: all loans. Student: only their own (row-level scoping).
  r.get('/', (req, res) => {
    const { status } = schemas.loanQuery.parse(req.query);
    const where = [];
    const args = [];
    if (!isStaff(req.user)) { where.push('l.student_id = ?'); args.push(req.user.id); }
    if (status) { where.push('l.status = ?'); args.push(status); }
    const rows = db
      .prepare(`${LOAN_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.created_at DESC, l.id DESC`)
      .all(...args);
    res.json({ data: rows.map(toLoan), count: rows.length });
  });

  // v1: GET /bookings/mine -> the logged-in student's own loans (newest first).
  r.get('/mine', authorize('student'), (req, res) => {
    const rows = db.prepare(`${LOAN_SELECT} WHERE l.student_id = ? ORDER BY l.created_at DESC, l.id DESC`).all(req.user.id);
    res.json({ data: rows.map(toLoan), count: rows.length });
  });

  r.get('/:id', (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const loan = findLoan(id);
    // Students get 404 (not 403) for loans they do not own, so they cannot probe other IDs.
    if (!loan || (!isStaff(req.user) && loan.studentId !== req.user.id)) throw notFound('Loan');
    res.json({ data: loan });
  });

  // Forward-only status transitions.
  r.patch('/:id/status', (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const { status: next } = schemas.loanStatus.parse(req.body);
    const loan = findLoan(id);
    if (!loan || (!isStaff(req.user) && loan.studentId !== req.user.id)) throw notFound('Loan');
    if (!isStaff(req.user) && next !== 'cancelled') throw forbidden('Students can only cancel their own loans');

    const allowed = LOAN_TRANSITIONS[loan.status];
    if (!allowed.includes(next)) {
      throw conflict('INVALID_TRANSITION', `Loan cannot move from '${loan.status}' to '${next}'`, { from: loan.status, to: next, allowed });
    }

    const releasesUnits = next === 'cancelled' || next === 'completed';
    db.transaction(() => {
      const res2 = db
        .prepare(`UPDATE loans SET status = @next, updated_at = datetime('now'), handled_by = @by,
                    confirmed_at = CASE WHEN @next = 'confirmed' THEN datetime('now') ELSE confirmed_at END,
                    completed_at = CASE WHEN @next = 'completed' THEN datetime('now') ELSE completed_at END,
                    cancelled_at = CASE WHEN @next = 'cancelled' THEN datetime('now') ELSE cancelled_at END
                  WHERE id = @id AND status = @from`)
        .run({ next, by: req.user.id, id, from: loan.status });
      if (res2.changes === 0) throw conflict('INVALID_TRANSITION', 'Loan was modified concurrently, reload and retry');
      if (releasesUnits) {
        db.prepare(`UPDATE equipment SET available_quantity = available_quantity + ?, updated_at = datetime('now') WHERE id = ?`)
          .run(loan.quantity, loan.equipmentId);
      }
    })();

    const updated = findLoan(id);
    events.loanUpdated(updated, loan.status, req.user);
    if (releasesUnits) {
      cache.invalidatePrefix('equipment:');
      events.availabilityChanged(findEquipment(loan.equipmentId), `loan.${next}`);
    }
    res.json({ data: updated });
  });

  return r;
}
