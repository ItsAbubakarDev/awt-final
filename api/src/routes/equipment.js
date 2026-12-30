import { Router } from 'express';
import { schemas } from '../validators.js';
import { authorize } from '../middleware/auth.js';
import { conflict, notFound } from '../errors.js';
import { toEquipment, toLoan, LOAN_SELECT } from '../mappers.js';
import { ACTIVE_STATUSES } from '../config.js';

/** Resource A: Lab Equipment (quantity). Staff/admin: full CRUD. Students: read only. */
export function equipmentRouter({ db, cache, events }) {
  const r = Router();
  const STAFF = ['staff', 'admin'];
  const findRow = (id) => db.prepare('SELECT * FROM equipment WHERE id = ?').get(id);
  const invalidate = () => cache.invalidatePrefix('equipment:');

  // Catalogue browse: the hottest read -> read-through cache + ETag/304 (Express default weak ETag).
  // Supports ?q= (or legacy ?search=), ?page=, ?limit= and returns { data, meta, count }.
  r.get('/', async (req, res) => {
    const q = schemas.equipmentQuery.parse(req.query);
    const term = q.q || q.search;
    const key = `equipment:list:${JSON.stringify({ term, category: q.category, available: q.available, page: q.page, limit: q.limit })}`;
    const { value, hit } = await cache.wrap(key, () => {
      const where = [];
      const args = {};
      if (term) { where.push('(name LIKE @s OR description LIKE @s OR lab LIKE @s OR category LIKE @s)'); args.s = `%${term}%`; }
      if (q.category) { where.push('category = @category'); args.category = q.category; }
      if (q.available === 'true') where.push('available_quantity > 0');
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
      const total = db.prepare(`SELECT COUNT(*) AS n FROM equipment ${whereSql}`).get(args).n;
      const rows = db
        .prepare(`SELECT * FROM equipment ${whereSql} ORDER BY name LIMIT @limit OFFSET @offset`)
        .all({ ...args, limit: q.limit, offset: (q.page - 1) * q.limit })
        .map(toEquipment);
      return { data: rows, meta: { page: q.page, limit: q.limit, total, totalPages: Math.max(1, Math.ceil(total / q.limit)) } };
    });
    res.set('X-Cache', hit ? 'HIT' : 'MISS').set('Cache-Control', 'private, no-cache');
    res.json({ ...value, count: value.data.length });
  });

  // Category list with counts, for the catalogue filter (cached like the rest of the catalogue).
  r.get('/categories', async (_req, res) => {
    const { value } = await cache.wrap('equipment:categories', () =>
      db.prepare('SELECT category, COUNT(*) AS count, SUM(available_quantity) AS available FROM equipment GROUP BY category ORDER BY category').all());
    res.json({ data: value });
  });

  r.get('/:id', async (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const { value, hit } = await cache.wrap(`equipment:item:${id}`, () => toEquipment(findRow(id)) ?? null);
    if (!value) throw notFound('Equipment');
    res.set('X-Cache', hit ? 'HIT' : 'MISS').set('Cache-Control', 'private, no-cache');
    res.json({ data: value });
  });

  // Nested URI: staff list the loans (B) of one equipment (A).
  r.get('/:id/loans', authorize(...STAFF), (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    if (!findRow(id)) throw notFound('Equipment');
    const { status } = schemas.loanQuery.parse(req.query);
    const rows = db
      .prepare(`${LOAN_SELECT} WHERE l.equipment_id = ? ${status ? 'AND l.status = ?' : ''} ORDER BY l.created_at DESC, l.id DESC`)
      .all(...(status ? [id, status] : [id]));
    res.json({ data: rows.map(toLoan), count: rows.length });
  });

  r.post('/', authorize(...STAFF), (req, res) => {
    const b = schemas.equipmentCreate.parse(req.body);
    const info = db
      .prepare(`INSERT INTO equipment (name,description,category,lab,total_quantity,available_quantity,created_by)
                VALUES (?,?,?,?,?,?,?)`)
      .run(b.name, b.description, b.category, b.lab, b.totalQuantity, b.totalQuantity, req.user.id);
    const item = toEquipment(findRow(info.lastInsertRowid));
    invalidate();
    events.catalogueChanged('created', item);
    events.availabilityChanged(item, 'equipment.created');
    res.status(201).location(`/api/equipment/${item.id}`).json({ data: item });
  });

  // PATCH (partial) and PUT (full replace) share the same logic.
  const update = (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const b = (req.method === 'PUT' ? schemas.equipmentCreate : schemas.equipmentUpdate).parse(req.body);
    const before = findRow(id);
    if (!before) throw notFound('Equipment');

    let available = before.available_quantity;
    let total = before.total_quantity;
    if (b.totalQuantity !== undefined) {
      const onLoan = before.total_quantity - before.available_quantity;
      if (b.totalQuantity < onLoan) {
        throw conflict('NOT_ENOUGH_UNITS', `Not enough units left: ${onLoan} unit(s) are currently on loan, total cannot go below that`, { onLoan, requestedTotal: b.totalQuantity });
      }
      total = b.totalQuantity;
      available = total - onLoan;
    }
    db.prepare(`UPDATE equipment SET name=?, description=?, category=?, lab=?, total_quantity=?, available_quantity=?, updated_at=datetime('now') WHERE id=?`)
      .run(b.name ?? before.name, b.description ?? before.description, b.category ?? before.category, b.lab ?? before.lab, total, available, id);
    const item = toEquipment(findRow(id));
    invalidate();
    events.catalogueChanged('updated', item);
    if (total !== before.total_quantity) events.availabilityChanged(item, 'equipment.updated');
    res.json({ data: item });
  };
  r.patch('/:id', authorize(...STAFF), update);
  r.put('/:id', authorize(...STAFF), update);

  r.delete('/:id', authorize(...STAFF), (req, res) => {
    const { id } = schemas.idParam.parse(req.params);
    const row = findRow(id);
    if (!row) throw notFound('Equipment');
    const active = db
      .prepare(`SELECT COUNT(*) AS n FROM loans WHERE equipment_id = ? AND status IN (${ACTIVE_STATUSES.map(() => '?').join(',')})`)
      .get(id, ...ACTIVE_STATUSES).n;
    if (active > 0) throw conflict('HAS_ACTIVE_LOANS', `Cannot delete: ${active} active loan(s) still hold units of this equipment`);
    db.transaction(() => {
      db.prepare('DELETE FROM loans WHERE equipment_id = ?').run(id); // only closed history remains
      db.prepare('DELETE FROM equipment WHERE id = ?').run(id);
    })();
    invalidate();
    const item = toEquipment(row);
    events.catalogueChanged('deleted', item);
    events.availabilityChanged({ ...item, availableQuantity: 0, totalQuantity: 0 }, 'equipment.deleted');
    res.status(204).end();
  });

  return r;
}
