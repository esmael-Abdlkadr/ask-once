import { amountText, type Deal, type Stage } from '@ask-once/contract';
import type { SilkColor } from '../ui/silk';

const dayMs = 24 * 60 * 60 * 1000;
const quietAfterDays = 5;

export const stages: readonly Stage[] = ['new', 'talking', 'offer', 'won', 'lost'];

export const stageColors: Record<Stage, SilkColor> = {
  new: 'calm',
  talking: 'calm',
  offer: 'turning',
  won: 'good',
  lost: 'calm',
};

export function isOpenStage(stage: Stage): boolean {
  return stage !== 'won' && stage !== 'lost';
}

export function quietDays({ stage, movedAt }: Deal, now: number): number | null {
  const days = Math.floor((now - Date.parse(movedAt)) / dayMs);
  return isOpenStage(stage) && days >= quietAfterDays ? days : null;
}

export function discountText({ unit, value, isByRule }: NonNullable<Deal['discount']>): string {
  return `${amountText(unit, value)} off, ${isByRule ? 'by your rule' : 'you said yes'}`;
}

export function totalOf(deals: readonly Deal[]): number {
  return deals.reduce((sum, { price }) => sum + price, 0);
}
