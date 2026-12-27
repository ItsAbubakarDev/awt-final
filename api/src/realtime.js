import { Server } from 'socket.io';
import { config } from './config.js';
import { verifyToken } from './middleware/auth.js';

/**
 * Real-time layer (Socket.IO).
 * Rooms:
 *   user:<id>  -> every socket of one user (students receive ONLY their own loan updates here)
 *   staff      -> all staff + admin sockets (they see every loan event)
 * Broadcast (all authenticated sockets): availability:changed, catalogue:changed
 */
export const EVENTS = Object.freeze({
  AVAILABILITY_CHANGED: 'availability:changed',
  CATALOGUE_CHANGED: 'catalogue:changed',
  LOAN_CREATED: 'loan:created',
  LOAN_UPDATED: 'loan:updated',
});

export function createRealtime(httpServer) {
  const io = new Server(httpServer, { cors: { origin: config.clientOrigin, credentials: true } });

  // Handshake authentication: socket must present a valid JWT.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.split(' ')[1];
      if (!token) return next(new Error('UNAUTHORIZED'));
      socket.data.user = verifyToken(token);
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.data.user;
    socket.join(`user:${id}`);
    if (role === 'staff' || role === 'admin') socket.join('staff');
    socket.emit('session:ready', { userId: id, role, rooms: [...socket.rooms].filter((r) => r !== socket.id) });
  });

  return createEmitter(io);
}

/** Thin emitter facade so routes never talk to Socket.IO directly (and tests can stub it). */
export function createEmitter(io) {
  const at = () => new Date().toISOString();
  return {
    io,
    availabilityChanged(equipment, cause) {
      io?.emit(EVENTS.AVAILABILITY_CHANGED, {
        equipmentId: equipment.id,
        name: equipment.name,
        availableQuantity: equipment.availableQuantity,
        totalQuantity: equipment.totalQuantity,
        cause,
        at: at(),
      });
    },
    catalogueChanged(action, equipment) {
      io?.emit(EVENTS.CATALOGUE_CHANGED, { action, equipmentId: equipment.id, equipment: action === 'deleted' ? null : equipment, at: at() });
    },
    loanCreated(loan) {
      io?.to(`user:${loan.studentId}`).to('staff').emit(EVENTS.LOAN_CREATED, { loan, at: at() });
    },
    loanUpdated(loan, previousStatus, actor) {
      io?.to(`user:${loan.studentId}`).to('staff').emit(EVENTS.LOAN_UPDATED, {
        loan,
        previousStatus,
        changedBy: { id: actor.id, role: actor.role, name: actor.name },
        at: at(),
      });
    },
  };
}
