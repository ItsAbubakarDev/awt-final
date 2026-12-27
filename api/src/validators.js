import { z } from 'zod';

const id = z.coerce.number().int().positive();

export const schemas = {
  idParam: z.object({ id }),
  register: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(100),
    regNo: z.string().trim().max(20).optional(),
  }),
  login: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }),
  // v1 login: { username, password }. "username" may also be an email, so midterm accounts still work.
  loginV1: z.object({ username: z.string().trim().toLowerCase().min(1).max(120), password: z.string().min(1) }),
  equipmentCreate: z.object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000).default(''),
    category: z.string().trim().min(2).max(60).default('General'),
    lab: z.string().trim().max(80).default(''),
    totalQuantity: z.coerce.number().int().min(0).max(10000),
  }),
  equipmentQuery: z.object({
    q: z.string().trim().max(100).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(100),
    category: z.string().trim().max(60).optional(),
    available: z.enum(['true', 'false']).optional(),
  }),
  loanCreate: z.object({
    equipmentId: id,
    quantity: z.coerce.number().int().min(1).max(100),
    purpose: z.string().trim().max(300).default(''),
    dueDate: z.string().date().optional(),
  }),
  loanQuery: z.object({
    status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
  }),
  loanStatus: z.object({ status: z.enum(['confirmed', 'completed', 'cancelled']) }),
  roleUpdate: z.object({ role: z.enum(['student', 'staff', 'admin']) }),
};
schemas.equipmentUpdate = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000),
    category: z.string().trim().min(2).max(60),
    lab: z.string().trim().max(80),
    totalQuantity: z.coerce.number().int().min(0).max(10000),
  })
  .partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Provide at least one field');
