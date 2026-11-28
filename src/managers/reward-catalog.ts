import type { RewardItem } from "@/common/setting-definition";
import { t } from "@/translations/helper";

export interface RewardCatalogRow { text: string; reward?: RewardItem; }

export function rewardCatalogRows(wishes: string[], items: RewardItem[]): RewardCatalogRow[] {
 return [
  ...wishes.map(text => ({ text })),
  ...items.filter(item => item.pointCost !== undefined).map(reward => ({
   text: `${reward.name} -${reward.pointCost} | ${reward.inventory ?? -1}`, reward: { ...reward },
  })),
 ];
}

function readRow(text: string) {
 const stock = text.match(/\s+\|\s*(-?\d+)\s*$/);
 if (!stock && /\s[+\-−]\s*\d+(?:\.\d+)?\s+\|/.test(text)) throw new Error(t("Check the reward details"));
 const priced = stock ? text.slice(0, stock.index).trim() : text;
 const price = priced.match(/\s+([+\-−])\s*(\d+(?:\.\d+)?)\s*$/);
 const name = price ? priced.slice(0, price.index).trim() : priced.trim();
 const cost = price ? Number(price[2]) : undefined;
 const inventory = stock ? Number(stock[1]) : undefined;
 if (!name || cost !== undefined && (!Number.isFinite(cost) || cost <= 0) || inventory !== undefined && (!Number.isSafeInteger(inventory) || inventory < -1 || cost === undefined)) throw new Error(t("Check the reward details"));
 return { name, cost, inventory };
}

/** Match unchanged/reordered entries first, so metadata remains attached to its reward. */
export function parseRewardCatalog(value: string, original: RewardCatalogRow[]) {
 const lines = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
 const parsed = lines.map(readRow);
 const remaining = new Set(original.map((_, index) => index));
 const matches: Array<number | undefined> = lines.map(() => undefined);
 for (const match of [
  (i: number, j: number) => lines[i] === original[j].text.trim(),
  (i: number, j: number) => parsed[i].name === readRow(original[j].text).name,
 ]) for (let i = 0; i < lines.length; i++) {
  if (matches[i] !== undefined) continue;
  const j = [...remaining].find(j => match(i, j));
  if (j !== undefined) { matches[i] = j; remaining.delete(j); }
 }
 // A rename in place retains its ID and custom properties. New rows otherwise get new IDs.
 if (lines.length === original.length) for (let i = 0; i < lines.length; i++) {
  if (matches[i] === undefined && remaining.has(i)) { matches[i] = i; remaining.delete(i); }
 }
 const wishes: string[] = [], rewards: RewardItem[] = [];
 lines.forEach((line, i) => {
  const previous = matches[i] === undefined ? undefined : original[matches[i]!].reward;
  const { name, cost, inventory } = parsed[i];
  if (previous || inventory !== undefined) {
   if (cost === undefined) throw new Error(t("Check the reward details"));
   rewards.push({ ...(previous || { id: `reward-${Date.now()}-${Math.random().toString(36).slice(2)}`, occurrence: "common" as const }), name, pointCost: cost, inventory: inventory ?? previous?.inventory ?? -1 });
  } else wishes.push(line);
 });
 return { wishes, rewards };
}
