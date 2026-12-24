export type Session =
  | { kind: 'guest' }
  | { kind: 'unregistered'; email: string }
  | { kind: 'client'; email: string; clientId: string }
  | { kind: 'admin'; email: string; isSuperAdmin: boolean; user: Record<string, unknown> };
