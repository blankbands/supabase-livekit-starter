// Vitest runs outside Next's bundler, which is what normally intercepts
// `server-only` imports and turns them into a build-time-only guard. This
// stub keeps that import a no-op under Vitest instead of always throwing.
export {};
