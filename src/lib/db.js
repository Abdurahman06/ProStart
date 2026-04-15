// src/lib/db.js — utility functions (no localStorage)

const RANK_GROUPS = [
  { name: 'Ученик', start: 1, end: 5, xpPerLevel: 200 },
  { name: 'Стажёр', start: 6, end: 10, xpPerLevel: 250 },
  { name: 'Младший специалист', start: 11, end: 15, xpPerLevel: 300 },
  { name: 'Специалист', start: 16, end: 20, xpPerLevel: 350 },
  { name: 'Старший специалист', start: 21, end: 25, xpPerLevel: 400 },
  { name: 'Эксперт', start: 26, end: 30, xpPerLevel: 450 },
  { name: 'Мастер', start: 31, end: 35, xpPerLevel: 500 },
  { name: 'Профи', start: 36, end: 40, xpPerLevel: 600 },
];

export function calculateStudentLevel(experience = 0) {
  let totalXp = 0;
  for (const group of RANK_GROUPS) {
    for (let i = group.start; i <= group.end; i++) {
      const nextXp = group.xpPerLevel;
      if (experience < totalXp + nextXp) {
        return `${group.name} ${i - group.start + 1}`;
      }
      totalXp += nextXp;
    }
  }
  return 'Легенда';
}

export function getRankProgress(experience = 0) {
  let totalXp = 0;
  for (const group of RANK_GROUPS) {
    for (let i = group.start; i <= group.end; i++) {
      const nextXp = group.xpPerLevel;
      if (experience < totalXp + nextXp) {
        return {
          current: experience - totalXp,
          total: nextXp,
          percent: Math.min(((experience - totalXp) / nextXp) * 100, 100),
          nextXp: nextXp - (experience - totalXp),
          level: `${group.name} ${i - group.start + 1}`
        };
      }
      totalXp += nextXp;
    }
  }
  return { current: 1, total: 1, percent: 100, nextXp: 0, level: 'Легенда' };
}

export function getRoleName(role) {
  const map = { student: 'Студент', mentor: 'Ментор', company: 'Компания' };
  return map[role] || 'Пользователь';
}

// Returns array of difficulty IDs available for a student's rank
export function getAllowedDifficulties(level) {
  if (!level) return [1, 2, 3, 4, 5, 6, 7, 8];
  
  if (level.startsWith('Ученик')) return [1];
  if (level.startsWith('Стажёр')) return [1, 2];
  if (level.startsWith('Младший')) return [2, 3];
  if (level.startsWith('Специалист')) return [3, 4];
  if (level.startsWith('Старший')) return [4, 5];
  if (level.startsWith('Эксперт')) return [5, 6];
  if (level.startsWith('Мастер')) return [6, 7];
  if (level.startsWith('Профи')) return [7, 8];
  if (level === 'Легенда') return [1, 2, 3, 4, 5, 6, 7, 8];
  
  return [1];
}

export function getDifficultyLabel(level) {
  if (!level) return null;
  const allowed = getAllowedDifficulties(level);
  const labels = [
    'Начальный', 'Элементарный', 'Базовый', 'Средний', 
    'Повышенный', 'Высокий', 'Сложный', 'Экспертный'
  ];
  
  if (allowed.length === 1) return labels[allowed[0] - 1];
  return `${labels[allowed[0] - 1]} — ${labels[allowed[allowed.length - 1] - 1]}`;
}

// Applicant helpers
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
