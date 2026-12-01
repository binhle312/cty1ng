// `pnpm check:status`: check the status word limit and the typed measure rule (docs/testing.md §4).
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  checkStatus,
  FOLLOW_UPS_PATH,
  readStatusWordLimit,
  STATUS_PATH,
} from "./lib/check-status.ts";
import { report } from "./lib/report.ts";

parseArgs();
const limit = readStatusWordLimit(process.env);
report(
  "check:status",
  limit.kind === "problem"
    ? [limit.problem]
    : checkStatus({
        statusMd: readFileSync(STATUS_PATH, "utf8"),
        followUpsMd: readFileSync(FOLLOW_UPS_PATH, "utf8"),
        wordLimit: limit.limit,
      }),
);
