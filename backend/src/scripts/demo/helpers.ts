import type { DigitalModel } from "../../models/DigitalModel";
import type { User } from "../../models/User";
import type { MeshAnalysis } from "../../utils/mesh/meshAccumulator";
import type { DemoUserKey } from "./fixtures";

export const DAY_IN_MS = 24 * 60 * 60 * 1000;

// Datas relativas a hoje: carências, filas e "há X dias" continuam coerentes
// em qualquer dia em que a demo for carregada.
export const daysAgo = (days: number, hour = 10): Date => {
  const date = new Date(Date.now() - days * DAY_IN_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
};

export const daysFromNow = (days: number, hour = 10): Date =>
  daysAgo(-days, hour);

// Com { silent: true } o Sequelize mantém o updatedAt informado.
export const stamp = (date: Date) => ({ createdAt: date, updatedAt: date });

export type DemoUsers = Record<DemoUserKey, User>;

export interface SeededModel {
  model: DigitalModel;
  analysis: MeshAnalysis | null;
}

export type DemoModels = Record<string, SeededModel>;
