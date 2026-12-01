// The checks behind `pnpm check:status`. Pure: the caller reads the environment and files.

export const STATUS_PATH = "docs/status.md";
export const FOLLOW_UPS_PATH = "docs/follow-ups.md";

export function readStatusWordLimit(
  env: NodeJS.ProcessEnv,
): { kind: "limit"; limit: bigint } | { kind: "problem"; problem: string } {
  // Keep the default in sync with docs/testing.md §4.
  const value = env.STATUS_MD_WORD_LIMIT ?? "2000";
  if (/^[0-9]+$/.test(value)) {
    const limit = BigInt(value);
    if (limit > 0n) return { kind: "limit", limit };
  }
  return { kind: "problem", problem: "STATUS_MD_WORD_LIMIT must be a positive whole number" };
}

function typedMeasureProblems(path: string, text: string): string[] {
  const measure =
    /(?:(?<![\p{L}\p{N}.])|(?<=\.\.)(?=\d))(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)[ -](?:bytes?|kb|rows?|tokens?)(?![\p{L}\p{N}])/giu;
  const problems: string[] = [];
  for (const [index, line] of text.split("\n").entries()) {
    for (const [text] of line.matchAll(measure)) {
      problems.push(
        `${path}:${index + 1}: typed measure "${text}". ` +
          "link to the record or the rule that owns the value (One home for each fact, `docs/workflows/pull-request.md`)",
      );
    }
  }
  return problems;
}

export function checkStatus(input: {
  statusMd: string;
  followUpsMd: string;
  wordLimit: bigint;
}): string[] {
  const problems = [
    ...typedMeasureProblems(STATUS_PATH, input.statusMd),
    ...typedMeasureProblems(FOLLOW_UPS_PATH, input.followUpsMd),
  ];
  const wordCount = input.statusMd.split(/\s+/).filter(Boolean).length;
  if (wordCount > input.wordLimit) {
    problems.push(`${STATUS_PATH} has ${wordCount} words, above the limit of ${input.wordLimit}`);
  }
  return problems;
}
