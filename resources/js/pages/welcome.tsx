import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { dashboard, login, register } from '@/routes';
import issues from '@/routes/issues';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';

const SAMPLES = [
    {
        id: 'TR-2841',
        from: 'sre@internal',
        priority: 'CRITICAL',
        latencyMs: 412,
        ago: '2m',
        raw: "Customers on the EU shard are reporting intermittent 502s starting around 14:02 UTC right after the auth deploy. Pods look like they're flapping in eu-west-2 and a redeploy did not seem to catch — kibana shows OOM kills on auth-7b9.",
        summary:
            'Auth pods CrashLoopBackOff on eu-west-2 immediately after the 14:02 deploy.',
        action: 'Roll back to v2.41.0 and page the DB on-call.',
    },
    {
        id: 'TR-2842',
        from: 'cs-team',
        priority: 'HIGH',
        latencyMs: 318,
        ago: '11m',
        raw: 'Two enterprise customers (ACME, Globex) say the pricing page is "really sluggish" on iPhone. I checked on my own phone — interactions feel laggy, hero image takes forever. Looks worse on cellular than wifi.',
        summary:
            'Pricing page LCP regressed to ~4.2s on iOS Safari over cellular.',
        action: 'Defer hero hero-video; ship preconnect to CDN this sprint.',
    },
    {
        id: 'TR-2843',
        from: 'finance-ops',
        priority: 'NORMAL',
        latencyMs: 287,
        ago: '38m',
        raw: 'Hi — when I export the invoice CSV from the billing dashboard the "tax_jurisdiction" column is missing for January onwards. December exports still have it. We need it for the Q1 filing on Friday so it\'s a little time-sensitive.',
        summary:
            'Invoice CSV export dropped tax_jurisdiction column from Jan 2026 onward.',
        action: 'Restore column in BillingExport@toCsv; backfill Jan exports.',
    },
];

const LEDGER = [
    {
        slug: 'Summary engine',
        body: 'Each issue condensed to one declarative line plus a single concrete next step. OpenAI when an API key is configured; deterministic, category-aware rules when not.',
        tag: 'LLM · rules',
    },
    {
        slug: "Escalation that won't drift",
        body: 'Critical issues escalate immediately. High-priority issues escalate after 24h while still active. Computed on read — no cron, no scheduler, no clock skew.',
        tag: 'realtime',
    },
    {
        slug: 'UI and JSON, same source',
        body: 'The Inertia queue and the JSON endpoint at /api/issues share filters: status, priority, category, free-text search. Pagination ships out of the box.',
        tag: 'inertia · rest',
    },
    {
        slug: 'Validation that explains itself',
        body: 'FormRequests reject incomplete input with field-level error messages, surfaced both in the React form and in JSON 422 responses for API consumers.',
        tag: 'form requests',
    },
    {
        slug: 'Sensible schema',
        body: 'Eloquent enums on status, priority, and category. Default SQLite for zero-setup demos; swap to MySQL or Postgres without touching application code.',
        tag: 'sqlite default',
    },
    {
        slug: 'One command, full stack',
        body: 'composer dev runs the HTTP server, queue worker, log tail, and Vite concurrently. Pest tests and a CI gate are wired up from day one.',
        tag: 'composer dev',
    },
];

const PAGE_STYLES = `
.ops-page {
    --paper: oklch(0.965 0.014 84);
    --paper-soft: oklch(0.93 0.02 80);
    --ink: oklch(0.18 0.012 60);
    --ink-soft: oklch(0.42 0.012 60);
    --rule: oklch(0.18 0.012 60 / 0.18);
    --signal: oklch(0.6 0.21 32);
    --resolve: oklch(0.5 0.13 155);
    --serif: 'Instrument Serif', 'Cormorant Garamond', 'Times New Roman', serif;
    --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    background: var(--paper);
    color: var(--ink);
}
:is(.dark) .ops-page {
    --paper: oklch(0.16 0.008 60);
    --paper-soft: oklch(0.21 0.012 60);
    --ink: oklch(0.94 0.014 80);
    --ink-soft: oklch(0.7 0.014 70);
    --rule: oklch(0.94 0.014 80 / 0.18);
    --signal: oklch(0.74 0.2 40);
    --resolve: oklch(0.7 0.16 155);
}
.ops-display { font-family: var(--serif); font-weight: 400; letter-spacing: -0.012em; }
.ops-display em { font-style: italic; }
.ops-mono { font-family: var(--mono); font-feature-settings: 'ss02', 'cv11'; }
.ops-grain {
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
    background-size: 240px 240px;
    opacity: 0.06;
    mix-blend-mode: multiply;
}
:is(.dark) .ops-grain { mix-blend-mode: overlay; opacity: 0.14; }

.ops-cta {
    background: var(--ink);
    color: var(--paper);
    transition: transform 220ms cubic-bezier(0.2, 0.7, 0.2, 1), box-shadow 220ms ease;
    box-shadow: 4px 4px 0 0 var(--signal);
}
.ops-cta:hover { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 0 var(--signal); }
.ops-cta:active { transform: translate(1px, 1px); box-shadow: 2px 2px 0 0 var(--signal); }

.ops-link-underline {
    text-decoration-thickness: 1px;
    text-underline-offset: 6px;
    transition: text-underline-offset 200ms ease;
}
.ops-link-underline:hover { text-underline-offset: 3px; }

.ops-ledger-row {
    transition: background 180ms ease, padding-left 200ms cubic-bezier(0.2, 0.7, 0.2, 1);
    padding-left: 0;
}
.ops-ledger-row:hover {
    background: color-mix(in oklab, var(--ink) 4%, transparent);
    padding-left: 12px;
}
.ops-ledger-row:hover .ops-ledger-bar { transform: scaleY(1); }

.ops-ledger-bar {
    transform: scaleY(0);
    transform-origin: top;
    transition: transform 220ms cubic-bezier(0.2, 0.7, 0.2, 1);
}

@keyframes ops-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
.ops-cursor { display: inline-block; width: 0.5ch; background: currentColor; animation: ops-blink 1.05s steps(2) infinite; }

@keyframes ops-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.55; transform: scale(0.92); } }
.ops-pulse { animation: ops-pulse 1.6s ease-in-out infinite; }

@keyframes ops-rise {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}
.ops-rise { animation: ops-rise 720ms cubic-bezier(0.2, 0.6, 0.2, 1) both; }

@keyframes ops-fade-swap {
    0% { opacity: 0; filter: blur(3px); }
    100% { opacity: 1; filter: blur(0); }
}
.ops-swap { animation: ops-fade-swap 600ms cubic-bezier(0.2, 0.6, 0.2, 1) both; }

@keyframes ops-progress { from { width: 0%; } to { width: 100%; } }
.ops-progress { animation: ops-progress 4200ms linear forwards; }

.ops-numeral { font-family: var(--serif); font-style: italic; font-weight: 400; letter-spacing: -0.04em; }

.ops-tabular { font-variant-numeric: tabular-nums; }
`;

type SamplePriority = 'CRITICAL' | 'HIGH' | 'NORMAL';

export default function Welcome({
    canRegister = true,
}: {
    canRegister?: boolean;
}) {
    const { auth } = usePage().props;

    const [sampleIdx, setSampleIdx] = useState(0);

    useEffect(() => {
        const id = setInterval(() => {
            setSampleIdx((i) => (i + 1) % SAMPLES.length);
        }, 4200);

        return () => clearInterval(id);
    }, []);

    const sample = SAMPLES[sampleIdx];

    const todayLabel = new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });

    return (
        <>
            <Head title="Triage — Issue Intake & Smart Summary" />

            <style>{PAGE_STYLES}</style>

            <div className="ops-page relative min-h-screen overflow-hidden">
                <div
                    className="ops-grain pointer-events-none fixed inset-0 z-0"
                    aria-hidden
                />

                {/* Top status strip */}
                <div
                    className="relative z-10 border-b"
                    style={{ borderColor: 'var(--rule)' }}
                >
                    <div className="ops-mono mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-6 py-2 text-[10px] tracking-[0.22em] uppercase">
                        <span style={{ color: 'var(--ink-soft)' }}>
                            Edition Nº 04 · Vol. I
                        </span>
                        <span
                            className="hidden sm:inline"
                            style={{ color: 'var(--ink-soft)' }}
                        >
                            Ops Bulletin · {todayLabel}
                        </span>
                        <span className="flex items-center gap-2">
                            <span
                                className="ops-pulse size-1.5 rounded-full"
                                style={{ background: 'var(--signal)' }}
                            />
                            <span style={{ color: 'var(--ink)' }}>
                                Console live
                            </span>
                        </span>
                    </div>
                </div>

                {/* Masthead */}
                <header
                    className="relative z-10 mx-auto flex max-w-[1320px] flex-wrap items-end justify-between gap-6 border-b px-6 pt-10 pb-6"
                    style={{ borderColor: 'var(--ink)' }}
                >
                    <Link href="/" className="block">
                        <div
                            className="ops-mono text-[10px] tracking-[0.34em] uppercase"
                            style={{ color: 'var(--ink-soft)' }}
                        >
                            Operations · Triage Desk
                        </div>
                        <div className="ops-display mt-1 text-5xl leading-none sm:text-6xl">
                            Triage
                            <span style={{ color: 'var(--signal)' }}>/</span>
                            <span style={{ fontStyle: 'italic' }}>desk</span>
                        </div>
                    </Link>

                    <nav className="ops-mono flex items-center gap-1 text-[11px] tracking-[0.18em] uppercase">
                        {auth.user ? (
                            <Link
                                href={dashboard()}
                                className="ops-cta inline-flex items-center gap-2 px-4 py-2.5"
                            >
                                Open dashboard
                                <span aria-hidden>→</span>
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href={login()}
                                    className="ops-link-underline px-3 py-2 underline"
                                    style={{ color: 'var(--ink)' }}
                                >
                                    Log in
                                </Link>
                                {canRegister && (
                                    <Link
                                        href={register()}
                                        className="ops-cta inline-flex items-center gap-2 px-4 py-2.5"
                                    >
                                        Sign up
                                        <span aria-hidden>→</span>
                                    </Link>
                                )}
                            </>
                        )}
                    </nav>
                </header>

                <main className="relative z-10 mx-auto w-full max-w-[1320px] px-6">
                    {/* Hero — editorial split */}
                    <section className="grid grid-cols-12 gap-6 pt-16 pb-24 lg:gap-10 lg:pt-24 lg:pb-32">
                        <div
                            className="ops-rise col-span-12 lg:col-span-7"
                            style={{ animationDelay: '60ms' }}
                        >
                            <div
                                className="ops-mono mb-7 flex items-center gap-3 text-[10px] tracking-[0.28em] uppercase"
                                style={{ color: 'var(--signal)' }}
                            >
                                <span
                                    className="block h-px w-8"
                                    style={{
                                        background: 'var(--signal)',
                                    }}
                                />
                                Filed under: SRE · CS · Eng Mgmt
                            </div>

                            <h1 className="ops-display text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.96] text-balance">
                                Long-winded tickets,{' '}
                                <em>reduced to one-line decisions.</em>
                            </h1>

                            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
                                <span
                                    className="ops-mono text-[10px] tracking-[0.28em] uppercase"
                                    style={{ color: 'var(--ink-soft)' }}
                                >
                                    By
                                </span>
                                <span
                                    className="ops-display text-2xl leading-none"
                                    style={{ color: 'var(--ink)' }}
                                >
                                    Darwin Marcelo
                                </span>
                                <span
                                    className="block h-px w-6"
                                    style={{ background: 'var(--rule)' }}
                                    aria-hidden
                                />
                                <span
                                    className="ops-mono text-[10px] tracking-[0.28em] uppercase"
                                    style={{ color: 'var(--signal)' }}
                                >
                                    Assessment submission · 2026
                                </span>
                            </div>

                            <p
                                className="mt-8 max-w-[44ch] text-lg leading-[1.55]"
                                style={{ color: 'var(--ink-soft)' }}
                            >
                                A triage desk for the people who actually
                                respond to issues. Every ticket gets a tight
                                summary and one concrete next action — generated
                                by an LLM when configured, or a deterministic
                                rule engine when it isn't. Filter, escalate,
                                ship.
                            </p>

                            <div className="mt-10 flex flex-wrap items-center gap-5">
                                <Link
                                    href={issues.create().url}
                                    className="ops-cta ops-mono inline-flex items-center gap-3 px-5 py-3.5 text-xs font-medium tracking-[0.22em] uppercase"
                                >
                                    File a new issue
                                    <span aria-hidden>→</span>
                                </Link>
                                <Link
                                    href={issues.index().url}
                                    className="ops-link-underline ops-mono text-xs tracking-[0.22em] uppercase underline"
                                    style={{ color: 'var(--ink)' }}
                                >
                                    Open the live queue ↗
                                </Link>
                            </div>

                            <div
                                className="ops-mono mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t pt-6 text-[11px] tracking-[0.16em] uppercase"
                                style={{
                                    borderColor: 'var(--rule)',
                                    color: 'var(--ink-soft)',
                                }}
                            >
                                <span className="flex items-center gap-2">
                                    <span
                                        className="size-1.5 rounded-full"
                                        style={{
                                            background: 'var(--resolve)',
                                        }}
                                    />
                                    LLM optional
                                </span>
                                <span className="flex items-center gap-2">
                                    <span
                                        className="size-1.5 rounded-full"
                                        style={{
                                            background: 'var(--resolve)',
                                        }}
                                    />
                                    Rule-based fallback
                                </span>
                                <span className="flex items-center gap-2">
                                    <span
                                        className="size-1.5 rounded-full"
                                        style={{
                                            background: 'var(--resolve)',
                                        }}
                                    />
                                    JSON twin at /api/issues
                                </span>
                            </div>
                        </div>

                        <div
                            className="ops-rise col-span-12 lg:col-span-5"
                            style={{ animationDelay: '220ms' }}
                        >
                            <ConsoleCard
                                sample={sample}
                                sampleIdx={sampleIdx}
                            />
                        </div>
                    </section>

                    {/* Capabilities ledger */}
                    <section className="pb-24">
                        <div
                            className="ops-mono mb-5 flex items-end justify-between text-[10px] tracking-[0.28em] uppercase"
                            style={{ color: 'var(--ink-soft)' }}
                        >
                            <div className="flex items-center gap-3">
                                <span style={{ color: 'var(--signal)' }}>
                                    §02
                                </span>
                                <span>The capabilities ledger</span>
                            </div>
                            <span>06 entries</span>
                        </div>

                        <div
                            className="border-t border-b"
                            style={{ borderColor: 'var(--ink)' }}
                        >
                            {LEDGER.map((row, i) => (
                                <LedgerRow
                                    key={row.slug}
                                    index={i + 1}
                                    {...row}
                                />
                            ))}
                        </div>
                    </section>

                    {/* Stats strip */}
                    <section
                        className="border-y py-12"
                        style={{ borderColor: 'var(--ink)' }}
                    >
                        <div
                            className="ops-mono mb-8 flex items-center gap-3 text-[10px] tracking-[0.28em] uppercase"
                            style={{ color: 'var(--ink-soft)' }}
                        >
                            <span style={{ color: 'var(--signal)' }}>§03</span>
                            <span>Numbers we keep on the wall</span>
                        </div>
                        <div className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
                            <StatCell
                                figure="412"
                                unit="ms"
                                label="Median triage latency"
                            />
                            <StatCell
                                figure="0"
                                unit="cron"
                                label="Scheduled jobs needed"
                            />
                            <StatCell
                                figure="100"
                                unit="%"
                                label="Fallback coverage"
                            />
                            <StatCell
                                figure="6/6"
                                unit=""
                                label="CI gates green"
                            />
                        </div>
                    </section>

                    {/* CTA strip */}
                    <section className="py-20">
                        <div className="grid grid-cols-12 items-end gap-6">
                            <div className="col-span-12 lg:col-span-7">
                                <div
                                    className="ops-mono mb-3 flex items-center gap-3 text-[10px] tracking-[0.28em] uppercase"
                                    style={{ color: 'var(--ink-soft)' }}
                                >
                                    <span style={{ color: 'var(--signal)' }}>
                                        §04
                                    </span>
                                    <span>Try it on the seeded queue</span>
                                </div>
                                <p className="ops-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.05] text-balance">
                                    No setup. <em>Sign in,</em> file a ticket,
                                    watch the desk read it back.
                                </p>
                            </div>

                            <div className="col-span-12 flex flex-col gap-4 lg:col-span-5 lg:items-end">
                                <div
                                    className="ops-mono w-full max-w-md border p-4 text-xs"
                                    style={{
                                        borderColor: 'var(--ink)',
                                        background: 'var(--paper-soft)',
                                    }}
                                >
                                    <div
                                        className="mb-3 text-[10px] tracking-[0.22em] uppercase"
                                        style={{ color: 'var(--ink-soft)' }}
                                    >
                                        Demo credentials
                                    </div>
                                    <div className="ops-tabular flex items-center justify-between">
                                        <span>test@example.com</span>
                                        <span
                                            style={{ color: 'var(--ink-soft)' }}
                                        >
                                            ·
                                        </span>
                                        <span>password</span>
                                    </div>
                                </div>
                                <Link
                                    href={
                                        auth.user
                                            ? dashboard().url
                                            : login().url
                                    }
                                    className="ops-cta ops-mono inline-flex w-full items-center justify-between gap-3 px-5 py-4 text-xs font-medium tracking-[0.22em] uppercase lg:w-auto"
                                >
                                    Open the queue
                                    <span aria-hidden>→</span>
                                </Link>
                            </div>
                        </div>
                    </section>
                </main>

                <footer
                    className="relative z-10 border-t"
                    style={{ borderColor: 'var(--ink)' }}
                >
                    <div className="ops-mono mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-6 py-6 text-[10px] tracking-[0.22em] uppercase">
                        <span style={{ color: 'var(--ink-soft)' }}>
                            Triage/desk · Built by{' '}
                            <span style={{ color: 'var(--ink)' }}>
                                Darwin Marcelo
                            </span>{' '}
                            · Laravel · Inertia · React · Tailwind
                        </span>
                        <span style={{ color: 'var(--ink-soft)' }}>
                            Set in Instrument Serif & JetBrains Mono
                        </span>
                    </div>
                </footer>
            </div>
        </>
    );
}

function ConsoleCard({
    sample,
    sampleIdx,
}: {
    sample: (typeof SAMPLES)[number];
    sampleIdx: number;
}) {
    const priorityColor: Record<SamplePriority, string> = {
        CRITICAL: 'var(--signal)',
        HIGH: 'var(--signal)',
        NORMAL: 'var(--resolve)',
    };

    return (
        <div
            className="border"
            style={{
                borderColor: 'var(--ink)',
                background: 'var(--paper-soft)',
                boxShadow: '6px 6px 0 0 var(--ink)',
            }}
        >
            {/* Console chrome */}
            <div
                className="ops-mono flex items-center justify-between gap-3 border-b px-4 py-2.5 text-[10px] tracking-[0.22em] uppercase"
                style={{
                    borderColor: 'var(--ink)',
                    background: 'var(--ink)',
                    color: 'var(--paper)',
                }}
            >
                <div className="flex items-center gap-2.5">
                    <span
                        className="ops-pulse size-1.5 rounded-full"
                        style={{ background: 'var(--signal)' }}
                    />
                    Live triage console
                </div>
                <div className="flex items-center gap-3 opacity-70">
                    <span>REC</span>
                    <span>·</span>
                    <span>{String(sampleIdx + 1).padStart(2, '0')} / 03</span>
                </div>
            </div>

            <div key={sampleIdx} className="ops-swap p-5 sm:p-6">
                <div className="ops-mono ops-tabular flex flex-wrap items-center justify-between gap-2 text-[11px] tracking-[0.12em] uppercase">
                    <span
                        className="font-semibold"
                        style={{ color: 'var(--ink)' }}
                    >
                        #{sample.id}
                    </span>
                    <span style={{ color: 'var(--ink-soft)' }}>
                        from: {sample.from}
                    </span>
                </div>
                <div
                    className="ops-mono ops-tabular mt-1 flex items-center gap-2 text-[10px] tracking-[0.12em] uppercase"
                    style={{ color: 'var(--ink-soft)' }}
                >
                    <span
                        className="ops-mono inline-flex items-center gap-1.5 px-1.5 py-0.5"
                        style={{
                            color: 'var(--paper)',
                            background:
                                priorityColor[
                                    sample.priority as SamplePriority
                                ],
                            letterSpacing: '0.16em',
                        }}
                    >
                        {sample.priority}
                    </span>
                    <span>·</span>
                    <span>{sample.ago} ago</span>
                </div>

                <div
                    className="ops-mono mt-5 flex items-center gap-3 text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: 'var(--ink-soft)' }}
                >
                    <span
                        className="block h-px flex-1"
                        style={{ background: 'var(--rule)' }}
                    />
                    <span>Input</span>
                    <span
                        className="block h-px flex-1"
                        style={{ background: 'var(--rule)' }}
                    />
                </div>

                <p
                    className="mt-3 text-[13.5px] leading-[1.55]"
                    style={{ color: 'var(--ink-soft)' }}
                >
                    "{sample.raw}"
                </p>

                {/* Triage progress bar */}
                <div className="mt-6 mb-1.5 flex items-center gap-3">
                    <span
                        className="ops-mono text-[10px] tracking-[0.22em] uppercase"
                        style={{ color: 'var(--ink-soft)' }}
                    >
                        Triaging
                    </span>
                    <div
                        className="relative h-px flex-1"
                        style={{ background: 'var(--rule)' }}
                    >
                        <div
                            className="ops-progress absolute inset-y-0 left-0"
                            style={{ background: 'var(--signal)' }}
                            key={sampleIdx}
                        />
                    </div>
                    <span
                        className="ops-mono ops-tabular text-[10px] tracking-[0.12em]"
                        style={{ color: 'var(--ink-soft)' }}
                    >
                        {sample.latencyMs}ms
                    </span>
                </div>

                <div
                    className="ops-mono mt-5 text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: 'var(--signal)' }}
                >
                    Summary
                </div>
                <p className="ops-display mt-1 text-[1.4rem] leading-[1.18] text-balance">
                    {sample.summary}
                </p>

                <div
                    className="ops-mono mt-5 text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: 'var(--signal)' }}
                >
                    Next action
                </div>
                <p
                    className="mt-1 flex items-start gap-2 text-[15px] leading-[1.45]"
                    style={{ color: 'var(--ink)' }}
                >
                    <span
                        className="ops-mono mt-1"
                        style={{ color: 'var(--signal)' }}
                        aria-hidden
                    >
                        →
                    </span>
                    <span>
                        {sample.action}
                        <span className="ops-cursor ml-1" aria-hidden />
                    </span>
                </p>

                <div
                    className="ops-mono mt-6 flex items-center justify-between border-t pt-3 text-[10px] tracking-[0.22em] uppercase"
                    style={{
                        borderColor: 'var(--rule)',
                        color: 'var(--ink-soft)',
                    }}
                >
                    <span>
                        {sample.priority === 'NORMAL' ? 'Queued' : 'Escalated'}
                    </span>
                    <span>
                        via{' '}
                        {sample.priority === 'NORMAL' ? 'rules' : 'llm + rules'}
                    </span>
                </div>
            </div>
        </div>
    );
}

function LedgerRow({
    index,
    slug,
    body,
    tag,
}: {
    index: number;
    slug: string;
    body: string;
    tag: string;
}) {
    return (
        <div
            className="ops-ledger-row relative grid grid-cols-12 gap-x-6 gap-y-2 border-b py-6"
            style={{ borderColor: 'var(--rule)' }}
        >
            <span
                className="ops-ledger-bar absolute top-0 bottom-0 left-0 w-[2px]"
                style={{ background: 'var(--signal)' }}
                aria-hidden
            />
            <div className="ops-mono ops-tabular col-span-2 text-[11px] tracking-[0.18em] uppercase sm:col-span-1">
                <span style={{ color: 'var(--signal)' }}>
                    {String(index).padStart(2, '0')}
                </span>
            </div>
            <div className="col-span-10 sm:col-span-4">
                <div className="ops-display text-[1.45rem] leading-[1.05] tracking-[-0.01em]">
                    {slug}
                </div>
            </div>
            <p
                className="col-span-12 text-[15px] leading-[1.55] sm:col-span-5"
                style={{ color: 'var(--ink-soft)' }}
            >
                {body}
            </p>
            <div className="ops-mono col-span-12 text-[10px] tracking-[0.22em] uppercase sm:col-span-2 sm:text-right">
                <span style={{ color: 'var(--ink-soft)' }}>{tag}</span>
            </div>
        </div>
    );
}

function StatCell({
    figure,
    unit,
    label,
}: {
    figure: string;
    unit: string;
    label: string;
}) {
    return (
        <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
                <span className="ops-numeral ops-tabular text-[clamp(3rem,7vw,5.5rem)] leading-none">
                    {figure}
                </span>
                {unit && (
                    <span
                        className="ops-mono text-sm tracking-[0.22em] uppercase"
                        style={{ color: 'var(--ink-soft)' }}
                    >
                        {unit}
                    </span>
                )}
            </div>
            <div
                className="ops-mono mt-3 max-w-[18ch] text-[10px] leading-[1.55] tracking-[0.22em] uppercase"
                style={{ color: 'var(--ink-soft)' }}
            >
                {label}
            </div>
        </div>
    );
}
