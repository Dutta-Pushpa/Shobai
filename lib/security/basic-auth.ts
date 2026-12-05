type Environment = Record<string, string | undefined>;

export type BasicAuthCredentials = {
  user: string;
  password: string;
};

export type BasicAuthStatus =
  | { state: "disabled" }
  | { state: "misconfigured" }
  | { state: "enabled"; credentials: BasicAuthCredentials };

/**
 * Optional deployment gate. Both values must be set; setting only one is a
 * configuration error and fails closed in proxy.ts. Values are server-only and
 * must never use a NEXT_PUBLIC_ prefix.
 */
export function getBasicAuthStatus(
  env: Environment = process.env,
): BasicAuthStatus {
  const user = env.SHOBAI_BASIC_AUTH_USER?.trim() ?? "";
  const password = env.SHOBAI_BASIC_AUTH_PASSWORD ?? "";

  if (!user && !password) return { state: "disabled" };
  if (!user || !password) return { state: "misconfigured" };
  return { state: "enabled", credentials: { user, password } };
}

export function constantTimeEqual(left: string, right: string): boolean {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |=
      (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

export function parseBasicAuthorization(
  header: string | null,
): BasicAuthCredentials | null {
  if (!header) return null;
  const match = /^Basic\s+(.+)$/i.exec(header.trim());
  if (!match) return null;

  try {
    const binary = atob(match[1]);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    const decoded = new TextDecoder().decode(bytes);
    const separator = decoded.indexOf(":");
    if (separator < 0) return null;
    return {
      user: decoded.slice(0, separator),
      password: decoded.slice(separator + 1),
    };
  } catch {
    return null;
  }
}

export function isBasicAuthAuthorized(
  header: string | null,
  credentials: BasicAuthCredentials,
): boolean {
  const provided = parseBasicAuthorization(header);
  if (!provided) return false;

  const userMatches = constantTimeEqual(provided.user, credentials.user);
  const passwordMatches = constantTimeEqual(
    provided.password,
    credentials.password,
  );
  return userMatches && passwordMatches;
}
