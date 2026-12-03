#!/usr/bin/env node
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const IGNORE_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "out",
  "build",
  "test-results",
  "playwright-report",
]);
const IGNORE_FILES = new Set(["package-lock.json", ".env.local", ".env"]);

const PATTERNS = [
  { name: "Supabase Secret Key", regex: /sb_secret_[A-Za-z0-9_-]{20,}/g },
  { name: "JWT Token", regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { name: "GitHub Token", regex: /gh[pousr]_[A-Za-z0-9]{20,}/g },
  { name: "OpenAI / Stripe Key", regex: /sk-[A-Za-z0-9]{20,}/g },
  { name: "Google API Key", regex: /AIza[0-9A-Za-z_-]{35}/g },
  { name: "Private Key Block", regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
];

let findings = 0;

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (entry.isFile() && !IGNORE_FILES.has(entry.name)) {
      const ext = path.extname(entry.name);
      if ([".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff2"].includes(ext)) continue;
      const content = fs.readFileSync(fullPath, "utf8");
      for (const { name, regex } of PATTERNS) {
        regex.lastIndex = 0;
        if (regex.test(content)) {
          console.error(`[SECRET SCAN] ${name} found in ${path.relative(ROOT, fullPath)}`);
          findings++;
        }
      }
    }
  }
}

scanDir(ROOT);
if (findings > 0) {
  console.error(`Secret scan failed with ${findings} finding(s).`);
  process.exit(1);
}
console.log("Secret scan passed: 0 findings.");
