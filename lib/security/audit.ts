/**
 * Security audit helpers for detecting accidental secret exposure and
 * configuration issues before deployment.
 */

export type SecretMatch = {
  file: string;
  line: number;
  match: string;
  rule: string;
};

const SECRET_PATTERNS: Array<{ rule: string; pattern: RegExp }> = [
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
    // Only quoted literals. Environment references and variable names are code,
    // not committed credentials.
    pattern: /(secret|password|token)[\s=:]+['"][A-Za-z0-9_\-\.]{12,}['"]/gi,
  },
];

/**
 * Scans the given file contents for potential secret exposure. Returns a list
 * of matches with file, line, matched text, and the rule that matched.
 */
export function auditSecretsInText(
  file: string,
  contents: string,
): SecretMatch[] {
  const matches: SecretMatch[] = [];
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

/**
 * Validates origin and ALLOWED_ORIGINS configuration for common misconfigurations.
 */
export function checkOriginConfig(env: Record<string, string | undefined>): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const allowedOriginsRaw = env.ALLOWED_ORIGINS ?? "";
  const origins = allowedOriginsRaw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  for (const origin of origins) {
    try {
      const url = new URL(origin);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        issues.push(`ALLOWED_ORIGINS entry uses invalid protocol: ${origin}`);
      }
    } catch {
      issues.push(`ALLOWED_ORIGINS entry is not a valid URL: ${origin}`);
    }
  }

  const basicAuthUser = env.SHOBAI_BASIC_AUTH_USER;
  const basicAuthPassword = env.SHOBAI_BASIC_AUTH_PASSWORD;
  if (basicAuthUser && !basicAuthPassword) {
    issues.push(
      "SHOBAI_BASIC_AUTH_USER is set without SHOBAI_BASIC_AUTH_PASSWORD; basic auth will fail closed.",
    );
  }
  if (basicAuthPassword && !basicAuthUser) {
    issues.push(
      "SHOBAI_BASIC_AUTH_PASSWORD is set without SHOBAI_BASIC_AUTH_USER; basic auth will fail closed.",
    );
  }

  return { valid: issues.length === 0, issues };
}

/**
 * High-level scan of multiple files for secret exposure.
 */
export function auditSecrets(
  files: Array<{ path: string; contents: string }>,
): SecretMatch[] {
  let allMatches: SecretMatch[] = [];
  for (const file of files) {
    allMatches = allMatches.concat(auditSecretsInText(file.path, file.contents));
  }
  return allMatches;
}