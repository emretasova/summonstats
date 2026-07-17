import { existsSync, readFileSync } from "node:fs";

const requiredFiles = [
  "README.md",
  "AGENTS.md",
  "PLANS.md",
  "docs/PRODUCT_SPEC.md",
  "docs/RIOT_COMPLIANCE.md",
  "docs/ARCHITECTURE.md",
  "docs/DATA_MODEL.md",
  "docs/API_AND_DATA_SOURCES.md",
  "docs/OTP_AND_STATISTICS.md",
  "docs/ANALYSIS_ENGINE.md",
  "docs/AI_ARCHITECTURE.md",
  "docs/COMPANION_ARCHITECTURE.md",
  "docs/FRONTEND_DESIGN_SYSTEM.md",
  "docs/SECURITY_AND_PRIVACY.md",
  "docs/TESTING_STRATEGY.md",
  "docs/DEPLOYMENT.md",
  "docs/IMPLEMENTATION_ROADMAP.md",
  "docs/IMPLEMENTATION_STATUS.md",
  "docs/DECISIONS.md",
  "docs/RISKS_AND_ASSUMPTIONS.md",
  "docs/frontend/FRONTEND_MASTER_PLAN.md",
  "docs/frontend/FRONTEND_EXECUTION_SYSTEM.md",
  "docs/frontend/FRONTEND_VISION.md",
  "docs/frontend/AUDIT.md",
  "docs/frontend/PAGE_MAP.md",
  "docs/frontend/PAGE_SPEC_TEMPLATE.md",
  "docs/frontend/REVIEW_LOG.md",
  "docs/frontend/CLOSURE_MATRIX.md",
  "docs/frontend/designs/immersive-esports-v1.md",
  "docs/frontend/reviews/visual-decisions.md",
  "docs/frontend/reviews/deferred-ideas.md",
  "docs/frontend/pages/FOUNDATION.md",
  "docs/frontend/pages/PUBLIC.md",
  "docs/frontend/pages/ACCOUNT.md",
  "docs/frontend/pages/OPERATIONS_AND_FUTURE.md",
  "docs/frontend/pages/00-app-shell.md",
  "docs/frontend/pages/01-public-home.md",
  "docs/frontend/pages/02-search-and-refresh.md",
  "docs/frontend/pages/03-public-player-profile.md",
  "docs/frontend/pages/04-match-detail.md",
  "docs/frontend/pages/05-champion-role.md",
  "docs/frontend/pages/06-matchup-lab.md",
  "docs/frontend/pages/07-specialist-leaderboard.md",
  "docs/frontend/pages/08-specialist-profile.md",
  "docs/frontend/pages/09-account-and-personal-progress.md",
  "docs/frontend/pages/10-admin.md",
  "docs/frontend/pages/11-companion-review.md",
];

const errors = [];

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    errors.push(`${file}: required document is missing`);
    continue;
  }

  const contents = readFileSync(file, "utf8");
  const firstContentLine = contents.split(/\r?\n/u).find((line) => line.trim());

  if (!firstContentLine?.startsWith("# ")) {
    errors.push(`${file}: first content line must be a level-one heading`);
  }
  if (!contents.endsWith("\n")) {
    errors.push(`${file}: file must end with a newline`);
  }
  if (/\uFFFD/u.test(contents)) {
    errors.push(`${file}: contains the Unicode replacement character`);
  }
  if (contents.split(/\r?\n/u).some((line) => /[ \t]+$/u.test(line))) {
    errors.push(`${file}: contains trailing whitespace`);
  }
}

const readme = readFileSync("README.md", "utf8");
const readmeLinkedFiles = requiredFiles.filter(
  (file) =>
    file.startsWith("docs/") &&
    (!file.startsWith("docs/frontend/") ||
      [
        "docs/frontend/FRONTEND_MASTER_PLAN.md",
        "docs/frontend/FRONTEND_EXECUTION_SYSTEM.md",
        "docs/frontend/FRONTEND_VISION.md",
        "docs/frontend/AUDIT.md",
        "docs/frontend/PAGE_MAP.md",
        "docs/frontend/CLOSURE_MATRIX.md",
      ].includes(file)),
);

for (const file of readmeLinkedFiles) {
  if (!readme.includes(`](${file})`)) {
    errors.push(`README.md: missing planning-document link to ${file}`);
  }
}

const compliance = readFileSync("docs/RIOT_COMPLIANCE.md", "utf8");
if (!/Every record was verified on 2026-07-14\./u.test(compliance)) {
  errors.push(
    "docs/RIOT_COMPLIANCE.md: source register must declare the approved verification date",
  );
}

for (const record of compliance.split(/(?=^### RC-\d+)/gmu).slice(1)) {
  const id = record.match(/^### (RC-\d+)/mu)?.[1] ?? "unknown record";
  if (!/- Official URLs?:/u.test(record)) {
    errors.push(`docs/RIOT_COMPLIANCE.md: ${id} is missing Official URL`);
  }
  for (const field of ["Classification", "Revalidate"]) {
    if (!record.includes(`- ${field}:`)) {
      errors.push(`docs/RIOT_COMPLIANCE.md: ${id} is missing ${field}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Documentation structure is valid (${requiredFiles.length} files).`,
  );
}
