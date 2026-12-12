import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const rootDir = process.cwd();
const envExamplePath = path.join(rootDir, ".env.example");
const envLocalPath = path.join(rootDir, ".env.local");
const nextBinPath = path.join(
  rootDir,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "next.cmd" : "next"
);

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const isProd = process.argv.includes("--prod");
const skipTests = process.argv.includes("--skip-test");
const isCheckOnly = process.argv.includes("--check");

function runNpm(args) {
  const result = spawnSync(npmCmd, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function readApiBaseUrl() {
  try {
    if (existsSync(envLocalPath)) {
      const content = readFileSync(envLocalPath, "utf8");
      const match = content.match(/^NEXT_PUBLIC_API_BASE_URL=(.+)$/m);
      if (match?.[1]) return match[1].trim();
    }
  } catch {
    // Ignore read errors
  }
  return "http://127.0.0.1:8000/api";
}

console.log("\n=== Digital Book Frontend — 1-Command Launcher ===");

// 1. Ensure .env.local exists (auto-copy from .env.example on first run)
if (!existsSync(envLocalPath)) {
  if (existsSync(envExamplePath)) {
    copyFileSync(envExamplePath, envLocalPath);
    console.log("[1/4] Created .env.local from .env.example");
  } else {
    console.warn("[1/4] Warning: .env.example not found, skipping .env.local setup.");
  }
} else {
  console.log("[1/4] .env.local already exists (kept as-is)");
}

// 2. Ensure dependencies are installed (auto-run npm install on first run)
if (!existsSync(nextBinPath)) {
  console.log("[2/4] Dependencies not found. Running npm install...");
  runNpm(["install"]);
} else {
  console.log("[2/4] Dependencies already installed");
}

// 3. Run unit & component tests before starting server
if (skipTests) {
  console.log("[3/4] Skipping unit tests (--skip-test)");
} else {
  console.log("[3/4] Running unit tests (npm test)...");
  runNpm(["test", "--", "--watchAll=false"]);
}

const apiBaseUrl = readApiBaseUrl();
console.log(`      API Base URL: ${apiBaseUrl}`);

if (isCheckOnly) {
  console.log("[4/4] All setup & verification steps passed (--check mode).\n");
  process.exit(0);
}

// 4. Launch Next.js (dev by default, or build + start with --prod)
if (isProd) {
  console.log("[4/4] Building and starting production server on http://localhost:3000 ...\n");
  runNpm(["run", "build"]);
  runNpm(["run", "start"]);
} else {
  console.log("[4/4] Starting development server on http://localhost:3000 ...\n");
  runNpm(["run", "dev"]);
}
