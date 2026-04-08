// src/lib/db.js — utility functions (no localStorage)

export function calculateStudentLevel(experience = 0) {
  if (experience < 50) return 'Начинающий 1';
  if (experience < 100) return 'Начинающий 2';
  if (experience < 150) return 'Начинающий 3';
  if (experience < 200) return 'Средний 1';
  if (experience < 250) return 'Средний 2';
  if (experience < 300) return 'Средний 3';
  if (experience < 350) return 'Продвинутый 1';
  if (experience < 400) return 'Продвинутый 2';
  return 'Продвинутый 3';
}

export function getRoleName(role) {
  const map = { student: 'Студент', mentor: 'Ментор', company: 'Компания' };
  return map[role] || 'Пользователь';
}

// Applicant helpers — work with API format
// Applicants: [{ userId, aboutMe, approach, appliedAt }]

export function getApplicantEntry(task, userId) {
  if (!task?.applicants?.length) return null;
  return task.applicants.find(a => a.userId === userId) || null;
}

export function isUserApplicant(task, userId) {
  return !!getApplicantEntry(task, userId);
}

export function getApplicantIds(task) {
  return (task?.applicants || []).map(a => a.userId);
}

// Returns array of difficulty IDs available for a student's rank
// Начинающий → Легчайший + Легкий
// Средний → Легкий + Средний
// Продвинутый → Средний + Сложный
export function getAllowedDifficulties(level) {
  if (!level) return [1, 2, 3, 4]; // no restriction
  if (level.startsWith('Начинающий')) return [1, 2];
  if (level.startsWith('Средний')) return [2, 3];
  if (level.startsWith('Продвинутый')) return [3, 4];
  return [1, 2, 3, 4];
}

export function getDifficultyLabel(level) {
  if (!level) return null;
  if (level.startsWith('Начинающий')) return 'Легчайший — Легкий';
  if (level.startsWith('Средний')) return 'Легкий — Средний';
  if (level.startsWith('Продвинутый')) return 'Средний — Сложный';
  return null;
}
