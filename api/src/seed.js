import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.js';

export const DEMO_PASSWORD = 'Password123!';

export const DEMO_USERS = [
  { name: 'System Admin', email: 'admin@cui.edu.pk', role: 'admin', reg_no: null },
  { name: 'Lab Staff (Rashid)', email: 'staff@cui.edu.pk', role: 'staff', reg_no: null },
  { name: 'Muhammad Abubakar', email: 'fa23-bcs-054@cui.edu.pk', role: 'student', reg_no: 'FA23-BCS-054' },
  { name: 'Ali Raza', email: 'fa23-bcs-010@cui.edu.pk', role: 'student', reg_no: 'FA23-BCS-010' },
];

// Test users required by the final-term exam (username login, password pass1234).
export const EXAM_PASSWORD = 'pass1234';
export const EXAM_USERS = [
  { name: 'Student One', username: 'student1', email: 'student1@cui.edu.pk', role: 'student', reg_no: 'FA23-BCS-001' },
  { name: 'Staff One', username: 'staff1', email: 'staff1@cui.edu.pk', role: 'staff', reg_no: null },
];

/** Idempotent: adds the exam users if they are missing (safe to run on every start). */
export function ensureExamUsers(db) {
  const hash = bcrypt.hashSync(EXAM_PASSWORD, 10);
  const insert = db.prepare('INSERT INTO users (name,username,email,password_hash,role,reg_no) VALUES (?,?,?,?,?,?)');
  let added = 0;
  for (const u of EXAM_USERS) {
    if (db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(u.username, u.email)) continue;
    insert.run(u.name, u.username, u.email, hash, u.role, u.reg_no);
    added++;
  }
  return added;
}

export const DEMO_EQUIPMENT = [
  { name: 'Arduino Uno R3 Kit', category: 'Microcontrollers', lab: 'Embedded Systems Lab', total: 12, description: 'Arduino Uno board with breadboard, jumpers and sensor pack.' },
  { name: 'Raspberry Pi 5 (8GB)', category: 'Single-board Computers', lab: 'IoT Lab', total: 6, description: 'Raspberry Pi 5 with power supply, case and 64GB microSD.' },
  { name: 'Digital Oscilloscope', category: 'Test & Measurement', lab: 'Electronics Lab', total: 3, description: '100 MHz 2-channel digital storage oscilloscope.' },
  { name: 'Digital Multimeter', category: 'Test & Measurement', lab: 'Electronics Lab', total: 20, description: 'Auto-ranging handheld multimeter with probes.' },
  { name: 'Logitech Webcam C920', category: 'Peripherals', lab: 'Computer Vision Lab', total: 8, description: '1080p USB webcam for CV projects.' },
  { name: 'ESP32 DevKit', category: 'Microcontrollers', lab: 'IoT Lab', total: 15, description: 'Wi-Fi + BLE development board.' },
  { name: 'VR Headset (Meta Quest 3)', category: 'XR Devices', lab: 'HCI Lab', total: 2, description: 'Standalone mixed-reality headset with controllers.' },
  { name: 'Soldering Station', category: 'Tools', lab: 'Electronics Lab', total: 5, description: 'Temperature-controlled soldering station.' },
];

// Extra catalogue items added for the final term. Inserted by name if missing (idempotent, keeps loans intact).
export const MORE_EQUIPMENT = [
  { name: 'STM32 Nucleo-F446RE', category: 'Microcontrollers', lab: 'Embedded Systems Lab', total: 10, description: 'ARM Cortex-M4 board with on-board ST-LINK debugger, Arduino-compatible headers.' },
  { name: 'Basys 3 FPGA Board', category: 'Digital Design', lab: 'Digital Logic Lab', total: 8, description: 'Xilinx Artix-7 FPGA trainer with switches, LEDs and seven-segment displays.' },
  { name: 'NVIDIA Jetson Orin Nano Kit', category: 'Single-board Computers', lab: 'AI Lab', total: 4, description: 'Edge AI developer kit for running vision and language models on-device.' },
  { name: 'Function Generator (20 MHz)', category: 'Test & Measurement', lab: 'Electronics Lab', total: 4, description: 'Arbitrary waveform generator: sine, square, triangle and pulse output.' },
  { name: 'Bench Power Supply (30 V / 5 A)', category: 'Test & Measurement', lab: 'Electronics Lab', total: 8, description: 'Adjustable linear DC supply with current limiting and dual displays.' },
  { name: 'Logic Analyzer (8-channel)', category: 'Test & Measurement', lab: 'Embedded Systems Lab', total: 3, description: 'USB logic analyzer for decoding I2C, SPI, UART and CAN signals.' },
  { name: 'Hot Air Rework Station', category: 'Tools', lab: 'Electronics Lab', total: 2, description: 'For SMD soldering and desoldering, with interchangeable nozzles.' },
  { name: 'Prusa MK4 3D Printer', category: 'Fabrication', lab: 'Fab Lab', total: 2, description: 'FDM printer with a 25 x 21 x 22 cm build volume; PLA and PETG supplied.' },
  { name: 'Intel RealSense D435', category: 'Peripherals', lab: 'Computer Vision Lab', total: 3, description: 'Stereo depth camera for 3D scanning, SLAM and gesture projects.' },
  { name: 'RPLIDAR A1 Laser Scanner', category: 'Sensors', lab: 'Robotics Lab', total: 5, description: '360-degree 2D LiDAR with a 12 m range for mapping and navigation.' },
  { name: 'Sensor Kit (37 modules)', category: 'Sensors', lab: 'IoT Lab', total: 10, description: 'Temperature, humidity, ultrasonic, PIR, gas and more, with jumper wires.' },
  { name: 'DJI Tello EDU Drone', category: 'Robotics', lab: 'Robotics Lab', total: 4, description: 'Programmable quadcopter with an SDK for Python and Scratch.' },
  { name: '6-DOF Robot Arm Kit', category: 'Robotics', lab: 'Robotics Lab', total: 3, description: 'Servo-driven arm with gripper, controllable from Arduino or ROS.' },
  { name: 'Wacom Intuos Drawing Tablet', category: 'Peripherals', lab: 'HCI Lab', total: 4, description: 'Pen tablet for UI sketching and usability studies.' },
  { name: 'Tobii Pro Nano Eye Tracker', category: 'XR Devices', lab: 'HCI Lab', total: 1, description: 'Screen-based eye tracker for user research and attention studies.' },
  { name: 'Cisco Catalyst 2960 Switch', category: 'Networking', lab: 'Networking Lab', total: 6, description: '24-port managed switch for VLAN and spanning-tree practicals.' },
  { name: 'Cisco 1941 Router', category: 'Networking', lab: 'Networking Lab', total: 6, description: 'Integrated services router for routing protocol labs (OSPF, EIGRP).' },
  { name: 'Crimping Tool and Cable Tester', category: 'Networking', lab: 'Networking Lab', total: 10, description: 'RJ45 crimper, cable stripper and continuity tester set.' },
];

export function ensureCatalogue(db) {
  const staff = db.prepare("SELECT id FROM users WHERE role = 'staff' ORDER BY id LIMIT 1").get();
  const insert = db.prepare(`INSERT INTO equipment (name,description,category,lab,total_quantity,available_quantity,created_by) VALUES (?,?,?,?,?,?,?)`);
  let added = 0;
  for (const e of MORE_EQUIPMENT) {
    if (db.prepare('SELECT id FROM equipment WHERE name = ?').get(e.name)) continue;
    insert.run(e.name, e.description, e.category, e.lab, e.total, e.total, staff?.id ?? null);
    added++;
  }
  return added;
}

export function seed(db, { reset = false } = {}) {
  if (reset) db.exec('DELETE FROM loans; DELETE FROM equipment; DELETE FROM users; DELETE FROM sqlite_sequence;');
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) { ensureExamUsers(db); ensureCatalogue(db); return false; }

  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const insertUser = db.prepare('INSERT INTO users (name,email,password_hash,role,reg_no) VALUES (?,?,?,?,?)');
  const insertEq = db.prepare(`INSERT INTO equipment (name,description,category,lab,total_quantity,available_quantity,created_by)
                               VALUES (?,?,?,?,?,?,?)`);
  db.transaction(() => {
    for (const u of DEMO_USERS) insertUser.run(u.name, u.email, hash, u.role, u.reg_no);
    const staffId = db.prepare("SELECT id FROM users WHERE role='staff'").get().id;
    for (const e of DEMO_EQUIPMENT) insertEq.run(e.name, e.description, e.category, e.lab, e.total, e.total, staffId);
  })();
  ensureExamUsers(db);
  ensureCatalogue(db);
  return true;
}

// `npm run seed` -> reset and reseed the database file
if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  const db = openDatabase();
  seed(db, { reset: true });
  console.log('Database reset and seeded. Demo password for all users:', DEMO_PASSWORD);
  for (const u of DEMO_USERS) console.log(`  ${u.role.padEnd(8)} ${u.email}`);
  for (const u of EXAM_USERS) console.log(`  ${u.role.padEnd(8)} ${u.username} / ${EXAM_PASSWORD}`);
}
