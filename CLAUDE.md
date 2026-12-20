@AGENTS.md

# Testing rule

Every feature, behavior change and bug fix ships with unit tests **in the same change**. No exceptions
for "small" or UI-only work.

- Use the `superpowers:test-driven-development` skill: write the failing test first, watch it fail for the
  right reason, then write the code that makes it pass.
- Tests live next to the code as `*.test.ts` / `*.test.tsx` (Jest + Testing Library). Cover the behavior a
  user sees, plus edge cases and error paths, not implementation details.
- Changing behavior means updating the tests that describe it, not deleting them.
- Before calling work done, run the whole suite, not just the new file: `npx tsc --noEmit`, `npx eslint src`
  and `npx jest`. Report any failure by name, even one you didn't cause.
