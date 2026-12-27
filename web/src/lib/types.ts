/** Resource A (variant 0): lab equipment, borrowed by quantity. */
export interface Resource {
  id: number;
  name: string;
  description: string;
  category: string;
  lab: string;
  totalQuantity: number;
  availableQuantity: number;
  onLoan: number;
}

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

/** Booking B (variant 0): a loan of some units of one piece of equipment. */
export interface Booking {
  id: number;
  equipmentId: number;
  equipmentName: string;
  studentId?: number;
  studentName?: string;
  studentRegNo?: string | null;
  quantity: number;
  status: BookingStatus;
  purpose: string;
  dueDate?: string | null;
  createdAt: string;
  /** Set only on the temporary row added by an optimistic update. */
  optimistic?: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface NewBooking {
  equipmentId: number;
  quantity: number;
  purpose: string;
}
