import type { LedgerFile } from "./records-counts.ts";

export function checkPrBody(input: {
  body: string;
  head: string;
  pr: number;
  changed: string[];
  ledger: LedgerFile[];
  baseLedger: LedgerFile[];
  lessons: LedgerFile[];
}): string[] {
  return [`PR #${input.pr} body check is unavailable.`];
}
