# Issue Intake & Smart Summary System

A Laravel + Inertia + React app that intakes support/ops issues, stores them, and turns each one into a one-line summary plus a suggested next action — using an LLM if configured, and a deterministic rule engine otherwise.

Built against `requirements.md`.

---

## Setup

Requires PHP 8.3+, Composer, Node 22+, npm.

```bash
composer setup       # install deps, copy .env, generate key, migrate, build assets
php artisan db:seed  # 8 hand-written + 5 random sample issues
composer dev         # serve + queue + log tail + vite at http://127.0.0.1:8000
```

Sign in with the seeded user, or register from the landing page:

- **Email:** `test@example.com`
- **Password:** `password`

### LLM (optional)

The summarizer falls back to the rule engine by default. To use OpenAI:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini   # default
```

Any failure (missing key, network error, malformed JSON) silently degrades to the rule-based path and tags the result with `summary_source: "rules"`.

---

## What's included

- **Web UI** — `/issues` (list with filters + search + pagination), `/issues/create`, `/issues/{id}`, `/issues/{id}/edit`. Escalation badge on overdue or critical issues.
- **JSON API** at `/api/issues` — full CRUD, same filters, `422` validation errors with field-level messages. Gated behind Sanctum personal access tokens (create one in **Settings → API tokens**).
- **AI summary + next action** generated on create, regenerated on update only when title/description/category/priority change.
- **Escalation rule** — critical issues escalate immediately; others escalate after their priority's SLA hours.
- **Tests** — Pest 4, 49 tests covering filters, validation, update flow, summary regeneration, and the rule engine's branching.

---

## API quick reference

```bash
TOKEN='paste-token-here'   # from Settings → API tokens
AUTH=(-H "Authorization: Bearer $TOKEN" -H 'Accept: application/json')

# List with filters
curl "${AUTH[@]}" 'http://127.0.0.1:8000/api/issues?priority=critical&status=open'

# Create
curl "${AUTH[@]}" -H 'Content-Type: application/json' \
  -X POST http://127.0.0.1:8000/api/issues \
  -d '{"title":"Checkout 500 on Safari","description":"Customers on Safari 17 cannot complete checkout.","priority":"high","category":"bug"}'

# Show
curl "${AUTH[@]}" http://127.0.0.1:8000/api/issues/1

# Update (partial)
curl "${AUTH[@]}" -H 'Content-Type: application/json' \
  -X PATCH http://127.0.0.1:8000/api/issues/1 \
  -d '{"status":"resolved"}'
```

---

## Architecture & key decisions

**Stack.** Laravel 13 + Inertia + React 19 + Tailwind v4 + shadcn/ui. Auth via Fortify (from the starter); kept because it gave a high-quality UI shell for free.

**Database — SQLite, relational.** Zero-setup for reviewers; switching to MySQL/Postgres is a config change. Relational over document because the access pattern is predictable filtering on a small set of indexed columns (`status`, `priority`, `category`).

**Enums as the source of truth.** `IssueStatus`, `IssuePriority`, `IssueCategory` are PHP backed enums with `label()` and `slaHours()`. They drive validation (`Rule::enum()`), the model casts, and the React form's dropdowns — adding a new case is a one-line change.

**Summarizer — strategy pattern.** `App\Contracts\IssueSummarizer` has two implementations:

- `RuleBasedSummarizer` — extracts the strongest sentence, maps keyword signals (`login`, `500`, `slow`, `refund`, …) to category- and priority-appropriate next actions.
- `OpenAiSummarizer` — calls `chat/completions` with `response_format: json_object`. **Wraps** the rule-based summarizer so any failure silently falls through. The LLM owns the happy path; the rule engine is the safety net.

`AppServiceProvider` binds the contract based on whether `services.openai.api_key` is set, so callers never branch on "do we have an LLM."

**One write path — `App\Actions\Issues\UpsertIssue`.** Both controllers (web Inertia, JSON API) defer to the same action. It (1) persists attributes, (2) stamps/clears `resolved_at` based on status, (3) re-runs the summarizer only when title/description/category/priority changed — so flipping to `resolved` doesn't waste an LLM call.

**Escalation as a computed accessor.** `Issue::isEscalated()` — no cron, no flag column to drift out of sync. Critical + active → escalated; otherwise active + age > SLA. Trade-off: can't index on it. The list page recomputes the count with the same SQL conditions; if we ever needed to index, the next step is denormalizing into `escalated_at` and updating it in the upsert action.

**Validation.** `StoreIssueRequest` / `UpdateIssueRequest`. The latter uses `sometimes` so `PATCH` partial updates work cleanly.

---

## What I'd improve with more time

- **Background summarization.** The LLM call is synchronous on store/update — a slow OpenAI request blocks the response. Dispatch a `RegenerateIssueSummary` job and show a "pending" state in the UI. Queue infra is already wired (database driver).
- **Token scopes + rate limiting.** Sanctum tokens are full-access today. Add scopes (`issues:read`, `issues:write`) and per-token rate limits.
- **Comments + audit log.** A real triage queue needs a comment thread and a status-change audit. New `comments` and `issue_events` tables.
- **Better LLM prompt.** Add 3–5 few-shot examples per category for tighter next-action recommendations; stream responses to the UI.
- **Browser tests.** Pest 4's browser plugin is installed — add happy-path tests around the create form and filter UI to lock the integration end-to-end.
- **Caching / FTS.** `IssueController::stats()` runs an extra query on every list (cache for 30s). `LIKE %term%` is fine for demo size; swap to SQLite FTS5 or Meilisearch for real volume.

---

## Quality gates

```bash
composer ci:check    # lint + format + types + tests
composer test        # Pint --test then artisan test (Pest)
```
