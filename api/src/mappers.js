export const toUser = (r) => r && ({ id: r.id, name: r.name, username: r.username ?? null, email: r.email, role: r.role, regNo: r.reg_no, createdAt: r.created_at });

export const toEquipment = (r) => r && ({
  id: r.id,
  name: r.name,
  description: r.description,
  category: r.category,
  lab: r.lab,
  totalQuantity: r.total_quantity,
  availableQuantity: r.available_quantity,
  onLoan: r.total_quantity - r.available_quantity,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const toLoan = (r) => r && ({
  id: r.id,
  equipmentId: r.equipment_id,
  equipmentName: r.equipment_name,
  studentId: r.student_id,
  studentName: r.student_name,
  studentRegNo: r.student_reg_no,
  quantity: r.quantity,
  status: r.status,
  purpose: r.purpose,
  dueDate: r.due_date,
  handledBy: r.handled_by,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  confirmedAt: r.confirmed_at,
  completedAt: r.completed_at,
  cancelledAt: r.cancelled_at,
});

export const LOAN_SELECT = `
  SELECT l.*, e.name AS equipment_name, u.name AS student_name, u.reg_no AS student_reg_no
  FROM loans l
  JOIN equipment e ON e.id = l.equipment_id
  JOIN users u ON u.id = l.student_id`;
