import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, Clock, TrendingUp } from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
    YAxis,
} from 'recharts';
import {
    EscalatedBadge,
    PriorityBadge,
    StatusBadge,
} from '@/components/issues/issue-badges';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { dashboard } from '@/routes';
import issues from '@/routes/issues';

type Bucket = { value: string; label: string; count: number };
type TrendPoint = { date: string; created: number; resolved: number };
type Escalated = {
    id: number;
    title: string;
    priority: { value: string; label: string };
    status: { value: string; label: string };
    submitter: string | null;
    created_at: string | null;
    age_hours: number | null;
};

type Props = {
    kpis: {
        total: number;
        active: number;
        escalated: number;
        resolved_this_week: number;
        created_this_week: number;
        avg_resolution_hours: number | null;
    };
    statusCounts: Bucket[];
    priorityCounts: Bucket[];
    categoryCounts: Bucket[];
    trend: TrendPoint[];
    escalated: Escalated[];
};

const STATUS_COLORS: Record<string, string> = {
    open: 'oklch(0.6 0.18 250)',
    in_progress: 'oklch(0.62 0.2 295)',
    resolved: 'oklch(0.7 0.18 155)',
    closed: 'oklch(0.6 0 0)',
};

const PRIORITY_COLORS: Record<string, string> = {
    low: 'oklch(0.7 0.18 155)',
    medium: 'oklch(0.72 0.13 220)',
    high: 'oklch(0.78 0.16 70)',
    critical: 'oklch(0.62 0.22 25)',
};

export default function Dashboard({
    kpis,
    statusCounts,
    priorityCounts,
    categoryCounts,
    trend,
    escalated,
}: Props) {
    const trendChartConfig: ChartConfig = {
        created: { label: 'Created', color: 'var(--primary)' },
        resolved: { label: 'Resolved', color: 'oklch(0.7 0.18 155)' },
    };

    const statusChartConfig: ChartConfig = Object.fromEntries(
        statusCounts.map((b) => [
            b.value,
            { label: b.label, color: STATUS_COLORS[b.value] },
        ]),
    );

    const priorityChartConfig: ChartConfig = Object.fromEntries(
        priorityCounts.map((b) => [
            b.value,
            { label: b.label, color: PRIORITY_COLORS[b.value] },
        ]),
    );

    const categoryChartConfig: ChartConfig = {
        count: { label: 'Issues', color: 'var(--primary)' },
    };

    const totalActiveStatus = statusCounts
        .filter((b) => b.value === 'open' || b.value === 'in_progress')
        .reduce((sum, b) => sum + b.count, 0);

    return (
        <>
            <Head title="Dashboard" />

            <div className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Reports
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Triage health at a glance — last 14 days.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href={issues.index().url}>
                            Open queue
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <Kpi label="Total issues" value={kpis.total} />
                    <Kpi
                        label="Active"
                        value={kpis.active}
                        accent="primary"
                        hint={`${kpis.created_this_week} new this week`}
                    />
                    <Kpi
                        label="Escalated"
                        value={kpis.escalated}
                        accent="red"
                        icon={AlertTriangle}
                    />
                    <Kpi
                        label="Resolved (7d)"
                        value={kpis.resolved_this_week}
                        accent="green"
                        icon={TrendingUp}
                    />
                    <Kpi
                        label="Avg resolution"
                        value={
                            kpis.avg_resolution_hours !== null
                                ? formatHours(kpis.avg_resolution_hours)
                                : '—'
                        }
                        icon={Clock}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Created vs resolved</CardTitle>
                            <CardDescription>
                                Daily volume over the last 14 days.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer
                                config={trendChartConfig}
                                className="aspect-[2/1] w-full"
                            >
                                <AreaChart
                                    data={trend}
                                    margin={{ left: 0, right: 8, top: 8 }}
                                >
                                    <defs>
                                        <linearGradient
                                            id="fill-created"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="0%"
                                                stopColor="var(--color-created)"
                                                stopOpacity={0.45}
                                            />
                                            <stop
                                                offset="100%"
                                                stopColor="var(--color-created)"
                                                stopOpacity={0.05}
                                            />
                                        </linearGradient>
                                        <linearGradient
                                            id="fill-resolved"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="0%"
                                                stopColor="var(--color-resolved)"
                                                stopOpacity={0.45}
                                            />
                                            <stop
                                                offset="100%"
                                                stopColor="var(--color-resolved)"
                                                stopOpacity={0.05}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        vertical={false}
                                        strokeDasharray="3 3"
                                    />
                                    <XAxis
                                        dataKey="date"
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={shortDay}
                                        tickMargin={8}
                                        minTickGap={24}
                                        fontSize={11}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={4}
                                        width={28}
                                        fontSize={11}
                                    />
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                labelFormatter={(label) =>
                                                    fullDay(String(label))
                                                }
                                                indicator="dot"
                                            />
                                        }
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="created"
                                        stroke="var(--color-created)"
                                        fill="url(#fill-created)"
                                        strokeWidth={2}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="resolved"
                                        stroke="var(--color-resolved)"
                                        fill="url(#fill-resolved)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>By status</CardTitle>
                            <CardDescription>
                                {totalActiveStatus} active of {kpis.total} total
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer
                                config={statusChartConfig}
                                className="mx-auto aspect-square max-h-[260px]"
                            >
                                <PieChart>
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                hideLabel
                                                nameKey="label"
                                            />
                                        }
                                    />
                                    <Pie
                                        data={statusCounts.filter(
                                            (b) => b.count > 0,
                                        )}
                                        dataKey="count"
                                        nameKey="label"
                                        innerRadius={60}
                                        strokeWidth={2}
                                    >
                                        {statusCounts
                                            .filter((b) => b.count > 0)
                                            .map((b) => (
                                                <Cell
                                                    key={b.value}
                                                    fill={
                                                        STATUS_COLORS[b.value]
                                                    }
                                                />
                                            ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                            <Legend
                                buckets={statusCounts}
                                colors={STATUS_COLORS}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>By priority</CardTitle>
                            <CardDescription>
                                Where the queue is concentrated.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer
                                config={priorityChartConfig}
                                className="aspect-[2/1] w-full"
                            >
                                <BarChart
                                    data={priorityCounts}
                                    margin={{ left: 0, right: 8, top: 8 }}
                                >
                                    <CartesianGrid
                                        vertical={false}
                                        strokeDasharray="3 3"
                                    />
                                    <XAxis
                                        dataKey="label"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={6}
                                        fontSize={11}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        width={28}
                                        fontSize={11}
                                    />
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                hideLabel
                                                nameKey="label"
                                            />
                                        }
                                    />
                                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                                        {priorityCounts.map((b) => (
                                            <Cell
                                                key={b.value}
                                                fill={PRIORITY_COLORS[b.value]}
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>By category</CardTitle>
                            <CardDescription>
                                What kind of work is coming in.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer
                                config={categoryChartConfig}
                                className="aspect-[2/1] w-full"
                            >
                                <BarChart
                                    data={[...categoryCounts].sort(
                                        (a, b) => b.count - a.count,
                                    )}
                                    layout="vertical"
                                    margin={{ left: 0, right: 16, top: 8 }}
                                >
                                    <CartesianGrid
                                        horizontal={false}
                                        strokeDasharray="3 3"
                                    />
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        fontSize={11}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        tickLine={false}
                                        axisLine={false}
                                        width={88}
                                        fontSize={11}
                                    />
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                hideLabel
                                                nameKey="label"
                                            />
                                        }
                                    />
                                    <Bar
                                        dataKey="count"
                                        fill="var(--color-count)"
                                        radius={[0, 6, 6, 0]}
                                    />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <AlertTriangle className="size-4 text-red-600 dark:text-red-400" />
                                Currently escalated
                            </CardTitle>
                            <CardDescription>
                                Active issues that have breached their SLA
                                window.
                            </CardDescription>
                        </div>
                        <Button asChild variant="ghost" size="sm">
                            <Link
                                href={`${issues.index().url}?priority=critical`}
                            >
                                View all
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {escalated.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Nothing currently escalated. Nice.
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50%]">
                                            Issue
                                        </TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Priority</TableHead>
                                        <TableHead>Submitter</TableHead>
                                        <TableHead>Age</TableHead>
                                        <TableHead className="w-12" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {escalated.map((issue) => (
                                        <TableRow key={issue.id}>
                                            <TableCell>
                                                <Link
                                                    href={
                                                        issues.show(issue.id)
                                                            .url
                                                    }
                                                    className="flex items-center gap-2"
                                                >
                                                    <span className="line-clamp-1 font-medium">
                                                        {issue.title}
                                                    </span>
                                                    <EscalatedBadge />
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    status={issue.status}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <PriorityBadge
                                                    priority={issue.priority}
                                                />
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {issue.submitter ?? '—'}
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {issue.age_hours !== null
                                                    ? formatHours(
                                                          issue.age_hours,
                                                      )
                                                    : '—'}
                                            </TableCell>
                                            <TableCell>
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    size="icon"
                                                >
                                                    <Link
                                                        href={
                                                            issues.show(
                                                                issue.id,
                                                            ).url
                                                        }
                                                    >
                                                        <ArrowRight className="size-4" />
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function Kpi({
    label,
    value,
    accent,
    hint,
    icon: Icon,
}: {
    label: string;
    value: number | string;
    accent?: 'primary' | 'red' | 'green';
    hint?: string;
    icon?: React.ComponentType<{ className?: string }>;
}) {
    const accentClass =
        accent === 'red'
            ? 'text-red-600 dark:text-red-400'
            : accent === 'green'
              ? 'text-emerald-600 dark:text-emerald-400'
              : accent === 'primary'
                ? 'text-primary'
                : 'text-foreground';

    return (
        <Card>
            <CardContent className="space-y-1 pt-6">
                <div className="flex items-center justify-between">
                    <p className="text-xs tracking-wide text-muted-foreground uppercase">
                        {label}
                    </p>
                    {Icon && (
                        <Icon className="size-3.5 text-muted-foreground" />
                    )}
                </div>
                <p className={`text-2xl font-semibold ${accentClass}`}>
                    {value}
                </p>
                {hint && (
                    <p className="text-xs text-muted-foreground">{hint}</p>
                )}
            </CardContent>
        </Card>
    );
}

function Legend({
    buckets,
    colors,
}: {
    buckets: Bucket[];
    colors: Record<string, string>;
}) {
    return (
        <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
            {buckets
                .filter((b) => b.count > 0)
                .map((b) => (
                    <div key={b.value} className="flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-sm"
                            style={{ backgroundColor: colors[b.value] }}
                        />
                        <span className="text-muted-foreground">{b.label}</span>
                        <span className="font-medium">{b.count}</span>
                    </div>
                ))}
        </div>
    );
}

function shortDay(iso: string): string {
    const date = new Date(iso);

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
}

function fullDay(iso: string): string {
    const date = new Date(iso);

    return date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
}

function formatHours(hours: number): string {
    if (hours < 1) {
        return `${Math.round(hours * 60)}m`;
    }

    if (hours < 24) {
        return `${hours.toFixed(1)}h`;
    }

    return `${(hours / 24).toFixed(1)}d`;
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
