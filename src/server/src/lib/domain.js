export const GOALS = ['hypertrophy', 'strength', 'fat_loss', 'rehab', 'posture'];
export const EXPERIENCE = ['beginner', 'intermediate', 'advanced'];
export const EQUIPMENT = ['bodyweight', 'dumbbell', 'barbell', 'machine', 'band'];
export const INJURIES = ['shoulder', 'knee', 'lower_back', 'ankle', 'wrist', 'elbow', 'neck'];
export const REGIONS = ['chest', 'back', 'shoulder', 'arm', 'core', 'lower'];

/** 训练目标 → 组次/强度参数（依据 NSCA-CSCS 4th 与 ACE 手册 5th） */
export const GOAL_PRESETS = {
  hypertrophy: { sets: 4, reps: '8-12', restSec: 90, loadHint: 'RIR 2', difficultyCap: 3 },
  strength: { sets: 4, reps: '4-6', restSec: 150, loadHint: 'RPE 8', difficultyCap: 3 },
  fat_loss: { sets: 3, reps: '12-15', restSec: 60, loadHint: 'RPE 7', difficultyCap: 2 },
  rehab: { sets: 3, reps: '12-15', restSec: 60, loadHint: '轻负荷/无痛范围', difficultyCap: 2 },
  posture: { sets: 3, reps: '12-15', restSec: 60, loadHint: '控制离心', difficultyCap: 2 },
};

export const DISCLAIMER =
  '本计划由 AI 依据公开循证资料生成，仅供参考，不能替代专业教练、康复师或医生的评估与指导。如有骨关节损伤、心血管或其他慢性疾病，请先遵医嘱。';

export const DEFAULT_SAFETY_NOTE =
  '出现关节刺痛、麻木或头晕等不适立即停止训练；训练前充分热身 5–10 分钟。';
