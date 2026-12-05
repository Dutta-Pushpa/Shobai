/**
 * scripts/check-secrets.mjs
 *
 * CLI script to scan the repository and built client assets for accidental
 * `NEXT_PUBLIC_*` secrets, provider keys, or credentials before deployment.
 * Exits non-zero if any potential secrets are found.
 *
 * Usage:
 *   node scripts/check-secrets.mjs
 *   node scripts/check-secrets.mjs --paths .next/standalone
 */

import { readdir } from "node:fs/promises";

const DEFAULT_PATHS = ["app", "components", "lib", "types", "scripts", "tests"];

const SECRET_PATTERNS = [
  {
    rule: "NEXT_PUBLIC secret variable",
    pattern: /NEXT_PUBLIC_[A-Z_]+/g,
  },
  {
    rule: "API key assignment",
    pattern: /(api[_-]?key|API_KEY)[\s=:]+['"]?[A-Za-z0-9_\-]{20,}['"]?/gi,
  },
  {
    rule: "Bearer token",
    pattern: /Bearer\s+[A-Za-z0-9_\-\.]{20,}/gi,
  },
  {
    rule: "Private key block",
    pattern: /-----BEGIN\s+(RSA\s+)?PRIVATE KEY-----/gi,
  },
  {
    rule: "Secret assignment",
    pattern: /(secret|password|token)[\s=:]+['"]?[A-Za-z0-9_\-\.]{12,}['"]?/gi,
  },
];

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".json",
  ".env",
  ".md",
  ".txt",
  ".html",
  ".css",
]);

function isTextFile(filePath) {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

async function readDirectoryRecursive(dir) {
  const results = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") {
        continue;
      }
      results.push(...(await readDirectoryRecursive(fullPath)));
    } else if (entry.isFile() && isTextFile(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function auditSecretsInText(file, contents) {
  const matches = [];
  const lines = contents.split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    for (const { rule, pattern } of SECRET_PATTERNS) {
      for (const match of line.matchAll(pattern)) {
        matches.push({
          file,
          line: lineIndex + 1,
          match: match[0].slice(0, 80),
          rule,
        });
      }
    }
  }
  return matches;
}

async function main() {
  const paths = process.argv.slice(2);
  const scanPaths = paths.length > 0 ? paths : DEFAULT_PATHS;

  const files = [];
  for (const scanPath of scanPaths) {
    try {
      const filePaths = await readDirectoryRecursive(scanPath);
      for (const filePath of filePaths) {
        try {
          const fs = await import("node:fs/promises");
          const contents = await fs.readFile(filePath, "utf8");
          files.push({ path: filePath, contents });
        } catch {
          // Skip unreadable files.
        }
      }
    } catch {
      // Path does not exist; skip.
    }
  }

  let allMatches = [];
  for (const file of files) {
    allMatches = allMatches.concat(auditSecretsInText(file.path, file.contents));
  }

  if (allMatches.length > 0) {
    console.error(`Potential secrets found in ${allMatches.length} location(s):\n`);
    for (const match of allMatches) {
      console.error(`  ${match.file}:${match.line} [${match.rule}] ${match.match}`);
    }
    console.error(
      "\nRemove any real credentials before deployment. Never commit provider keys, passwords, or tokens.",
    );
    process.exitCode = 1;
  } else {
    console.log("No potential secrets found.");
  }
}

main().catch((error) => {
  console.error("Secret scan failed:", error);
  process.exitCode = 1;
});
