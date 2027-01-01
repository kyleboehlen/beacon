---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## Beacon: where tests run

Tests in this repo run in Docker containers (most in watch mode; the table says how to run each). **Never run `npx vitest` or `dotnet test` directly.** "Red" and "green" mean what the container logs say. Before the first cycle, read the strategy file for every stack the slice touches and follow it, including its test conventions:

| Stack | Strategy file | Container | Read results |
|---|---|---|---|
| Frontend (Vue, Pinia, TS) | `.agents/commands/vitest.md` | `beacon-vitest` (service `frontend-test`) | `logs --no-log-prefix --tail 100 frontend-test` |
| Backend logic (C#) | `.agents/commands/xunit.md` | `beacon-xunit` (service `backend-test`) | `logs --no-log-prefix --tail 100 backend-test` |
| Backend endpoints | `.agents/commands/http-tests.md` | `beacon-http-test-dev` (service `http-test`) | `restart http-test`, then `logs --no-log-prefix --tail 100 http-test` |
| User flows (e2e) | `.agents/commands/playwright.md` | `beacon-playwright` (service `playwright`) | `up playwright` (runs once, not watch mode) |

Every command in the last column follows `docker compose -f beacon-infra/docker-compose-develop.yml`, run from the repo root, so it reaches this checkout's containers in the main checkout and in a dev worktree slot alike.

Also follow `.aiassistant/rules/testing-conventions.md` (what to test and what not to test). For `.vue` changes, the accessibility assertions in `vitest.md` are part of the slice, not a follow-up. WCAG 2.1 AA per `.agents/commands/accessibility.md` is mandatory.

Watch containers take a few seconds to re-run after a file change. Read the logs, wait, and read again before calling a cycle red or green. If a container is not running, stop and tell the user. Don't start it with a command the strategy file doesn't give.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

**Beacon: seams from a plan.** When you run as a step of `execute-plan`, the seams listed for your step in the plan file are the pre-agreed seams. The user confirmed them during `implementation-plan`, so don't ask again. If the step can't be done without a seam the plan doesn't list, stop and ask the user: name the seam you need and why, and write no test for it until they agree.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Mock drift**: a boundary mock returns, raises or writes something the real dependency never would, so the test passes against behaviour that doesn't exist. Take the mock's behaviour from an independent source of truth too: a recorded response, the dependency's docs or types, a contract test.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `beacon-code-review` skill), not the red → green implementation cycle.

## Beacon: real-use checks and manual tests

Automated tests don't see everything a player sees. For anything a container can't prove, check it yourself in the real setup first (**real-use checks**), whenever it's possible, not only when it's convenient:

- the flow in the running app (the `frontend-dev` service), step by step, with the expected result for each step
- keyboard-only and announcement passes for any `.vue` change (Tab order, focus, and what the accessibility tree and `aria-live` regions announce)
- reload persistence, when state should survive a page reload
- HTTP calls against a live backend, when an endpoint changed
- running a script, skill or hook the way it's used, when one changed

Hand the user a **manual test list** only for what you can't do yourself, such as typing into Claude Code's own prompt (for example `/clear`). The user has no screen reader, so never hand them a screen-reader pass. Write each one as: **Do** (exact steps) → **Expect** (what should happen). The user runs these; you don't mark them passed.

## Beacon: commits only with the codeword

Never run `git commit` without the user's codeword (see "Git" in `CLAUDE.md`). When a slice or a step is green, stop and report: what changed, which containers are green, the real-use checks you ran and what they showed, the manual test list, and a suggested commit message without attribution trailers. End with "Can I make this scoped commit?" on its own line, then wait for the user's "make it so" or their own commit.
