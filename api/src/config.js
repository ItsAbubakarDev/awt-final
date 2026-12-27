import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  clientOrigin: (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(','),
  dbFile: process.env.DB_FILE || './data/booking.db',
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS || 60),
};

export const ROLES = Object.freeze({ STUDENT: 'student', STAFF: 'staff', ADMIN: 'admin' });

export const LOAN_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

// Forward-only state machine: pending -> confirmed -> completed, or -> cancelled.
export const LOAN_TRANSITIONS = Object.freeze({
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
});

// Statuses that hold units of equipment (units are reserved at creation time).
export const ACTIVE_STATUSES = ['pending', 'confirmed'];
