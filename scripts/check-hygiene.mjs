#!/usr/bin/env node
/**
 * Buruu repository hygiene, secret, client-bundle, and documentation guard.
 *
 * Exits 0 only when all checks pass; exits 1 with actionable findings otherwise.
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const failures = [];

function fail(category, message) {
  failures.push(`[${category}] ${message}`);
}

function getTrackedFiles() {
  const out = execSync("git ls-files", { cwd: ROOT, encoding: "utf8" });
  return out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function isBinaryPath(relPath) {
  return /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|eot|pdf|mp4|mov|mp3|wav|zip|gz)$/i.test(
    relPath
  );
}

function walkDir(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) walkDir(full, out);
    else out.push(full);
  }
  return out;
}

const trackedFiles = getTrackedFiles();

// 1. Forbidden tracked files (private working files, secrets, local DBs, legacy dirs)
const FORBIDDEN_TRACKED_PATTERNS = [
  /^\.research\//,
  /^\.context\//,
  /^(AGENTS|CLAUDE|GEMINI)\.md$/,
  /^\.cursorrules$/,
  /^\.(cursor|claude)\//,
  /^DESIGN\.md$/,
  /^\.env$/,
  /^\.env\.(?!example$).+/,
  /\.(db|db-wal|db-shm|sqlite|sqlite3|pem|key|p12|keystore)$/i,
  /^(apps|contracts)\//,
];

for (const file of trackedFiles) {
  for (const rx of FORBIDDEN_TRACKED_PATTERNS) {
    if (rx.test(file)) {
      fail("FORBIDDEN_FILE", `Tracked path must not be committed: ${file}`);
    }
  }
}

// 2. Secret pattern scan across tracked text files
const SECRET_PATTERNS = [
  { name: "Stellar secret seed", rx: /\bS[A-Z2-7]{55}\b/ },
  {
    name: "Private key PEM block",
    rx: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/,
  },
  { name: "GitHub token", rx: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
];

for (const file of trackedFiles) {
  if (isBinaryPath(file) || file === "scripts/check-hygiene.mjs") continue;
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const { name, rx } of SECRET_PATTERNS) {
    if (rx.test(content)) {
      fail("SECRET_LEAK", `${name} pattern detected in ${file}`);
    }
  }
}

// 3. Server-only env var exposure in client components & compiled .next/static
const SERVER_ONLY_ENVS = [
  "TRUSTLESS_WORK_API_KEY",
  "CI_ATTESTOR_SECRET",
  "GITHUB_WEBHOOK_SECRET",
  "DATABASE_AUTH_TOKEN",
  "DATABASE_URL",
];

for (const file of trackedFiles) {
  if (!file.startsWith("src/") || isBinaryPath(file)) continue;
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");
  const isClientFile =
    /^\s*["']use client["'];/m.test(content) ||
    file.startsWith("src/components/");
  if (!isClientFile) continue;

  for (const envName of SERVER_ONLY_ENVS) {
    if (content.includes(envName)) {
      fail(
        "CLIENT_SECRET_BOUNDARY",
        `Server-only env ${envName} referenced in client file ${file}`
      );
    }
  }
}

const nextStaticDir = path.join(ROOT, ".next/static");
if (fs.existsSync(nextStaticDir)) {
  const staticFiles = walkDir(nextStaticDir).filter(
    (f) => !isBinaryPath(f)
  );
  for (const full of staticFiles) {
    const content = fs.readFileSync(full, "utf8");
    for (const envName of SERVER_ONLY_ENVS) {
      if (content.includes(envName)) {
        fail(
          "CLIENT_BUNDLE_LEAK",
          `Server-only env ${envName} found in compiled bundle ${path.relative(ROOT, full)}`
        );
      }
    }
  }
}

// 4. Placeholder & starter-template hygiene in tracked source/docs
const PLACEHOLDER_PATTERNS = [
  { name: "TODO/FIXME marker", rx: /\b(TODO|FIXME|XXX)\b/ },
  { name: "Lorem ipsum placeholder", rx: /\blorem ipsum\b/i },
  { name: "Unreplaced example.com URL", rx: /https?:\/\/example\.com\b/i },
];

for (const file of trackedFiles) {
  if (
    isBinaryPath(file) ||
    file === "package-lock.json" ||
    file === "scripts/check-hygiene.mjs" ||
    file.startsWith("tests/")
  ) {
    continue;
  }
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const { name, rx } of PLACEHOLDER_PATTERNS) {
    if (rx.test(content)) {
      fail("PLACEHOLDER", `${name} found in ${file}`);
    }
  }
}

// 5. Public markdown hygiene: no private workflow refs, no starter template, no overclaims, valid local links
const PUBLIC_MD_FILES = trackedFiles.filter((f) => f.endsWith(".md"));
const PRIVATE_DOC_REFS = [
  { name: "Starter template heading", rx: /^#\s+hackathon-starter\b/m },
  { name: "Private .research/ reference", rx: /\.research\// },
  { name: "Private .context/ reference", rx: /\.context\// },
  { name: "Private AGENTS.md reference", rx: /\bAGENTS\.md\b/ },
  { name: "Private CLAUDE.md reference", rx: /\bCLAUDE\.md\b/ },
  { name: "Private GEMINI.md reference", rx: /\bGEMINI\.md\b/ },
];

const OVERCLAIM_PATTERNS = [
  { name: "Overclaim (production-ready)", rx: /\bproduction-ready\b/i },
  { name: "Overclaim (fully audited)", rx: /\bfully audited\b/i },
  { name: "Overclaim (100% secure)", rx: /\b100%\s+secure\b/i },
  { name: "Overclaim (guaranteed safe)", rx: /\bguaranteed safe\b/i },
  { name: "Overclaim (hack-proof)", rx: /\bhack-proof\b/i },
];

const MD_LINK_RX = /\[[^\]]*\]\(([^)]+)\)/g;

for (const file of PUBLIC_MD_FILES) {
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");

  for (const { name, rx } of PRIVATE_DOC_REFS) {
    if (rx.test(content)) {
      fail("PUBLIC_DOC_HYGIENE", `${name} found in public doc ${file}`);
    }
  }
  for (const { name, rx } of OVERCLAIM_PATTERNS) {
    if (rx.test(content)) {
      fail("OVERCLAIM", `${name} found in public doc ${file}`);
    }
  }

  // Verify relative markdown links resolve to existing files
  let match;
  while ((match = MD_LINK_RX.exec(content)) !== null) {
    const rawTarget = match[1].trim().split(/\s+/)[0];
    if (
      !rawTarget ||
      rawTarget.startsWith("#") ||
      /^(https?:|mailto:|tel:)/i.test(rawTarget)
    ) {
      continue;
    }
    const cleanTarget = rawTarget.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;
    const resolved = path.resolve(path.dirname(fullPath), cleanTarget);
    if (!fs.existsSync(resolved)) {
      fail(
        "BROKEN_LINK",
        `Broken relative link (${rawTarget}) in ${file}`
      );
    }
  }
}

// 6. .env.example sanity check (must exist and have no real secret values)
const envExamplePath = path.join(ROOT, ".env.example");
if (!fs.existsSync(envExamplePath)) {
  fail("ENV_EXAMPLE", "Missing .env.example at repository root");
}

if (failures.length > 0) {
  console.error(`HYGIENE CHECK FAILED (${failures.length} issue${failures.length === 1 ? "" : "s"}):`);
  for (const msg of failures) {
    console.error(`  - ${msg}`);
  }
  process.exit(1);
}

console.log(
  `HYGIENE CHECK PASSED (${trackedFiles.length} tracked files scanned, 0 violations)`
);
