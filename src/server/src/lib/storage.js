import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../config.js';

const DIR = config.runtimeDir;

function ensureDir() {
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
}

export function readAll(name, fallback) {
  ensureDir();
  const file = join(DIR, `${name}.json`);
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function writeAll(name, value) {
  ensureDir();
  writeFileSync(join(DIR, `${name}.json`), JSON.stringify(value, null, 2), 'utf8');
}

export function savePlan(plan) {
  const plans = readAll('plans', {});
  plans[plan.planId] = plan;
  writeAll('plans', plans);
  return plan;
}

export function getPlan(planId) {
  return readAll('plans', {})[planId] || null;
}

export function getUserProfile() {
  return readAll('user_profile', null);
}

export function saveUserProfile(profile) {
  writeAll('user_profile', profile);
  return profile;
}
