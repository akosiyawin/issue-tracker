import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    CategoryBadge,
    EscalatedBadge,
    PriorityBadge,
    StatusBadge,
} from '@/components/issues/issue-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import issues from '@/routes/issues';
import type {
    IssueFilters,
    IssueOptions,
    IssueRecord,
    IssueStats,
    Paginated,
} from '@/types/issue';

const ALL = '__all__';

type Props = {
    issues: Paginated<IssueRecord>;
    filters: IssueFilters;
    options: IssueOptions;
    stats: IssueStats;
};

export default function IssuesIndex({
    issues: list,
    filters,
    options,
    stats,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const apply = (next: IssueFilters) => {
        router.get(
            issues.index().url,
            {
                ...filters,
                ...next,
                search: next.search ?? filters.search ?? undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const submitSearch = (e: React.FormEvent) => {
        e.preventDefault();
        apply({ search: search.trim() || null });
    };

    useEffect(() => {
        const trimmed = search.trim();
        const current = filters.search ?? '';

        if (trimmed === current) {
            return;
        }

        const handle = setTimeout(() => {
            router.get(
                issues.index().url,
                {
                    ...filters,
                    search: trimmed || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        }, 300);

        return () => clearTimeout(handle);
    }, [search, filters]);

    const clearFilters = () => {
        router.get(
            issues.index().url,
            {},
            { preserveState: false, replace: true },
        );
    };

    const hasFilters = Boolean(
        filters.status ||
        filters.priority ||
        filters.category ||
        filters.search,
    );

    return (
        <>
            <Head title="Issues" />

            <div className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Issues
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Triage queue with AI-assisted summaries.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={issues.create().url}>
                            <Plus className="size-4" />
                            New issue
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Total" value={stats.total} />
                    <StatCard label="Open" value={stats.open} accent="blue" />
                    <StatCard
                        label="In progress"
                        value={stats.in_progress}
                        accent="violet"
                    />
                    <StatCard
                        label="Escalated"
                        value={stats.escalated}
                        accent="red"
                    />
                </div>

                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="text-sm font-medium">
                            Filter
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-end gap-3 pt-4">
                        <form
                            onSubmit={submitSearch}
                            className="relative min-w-[200px] flex-1"
                        >
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search title or description"
                                className="pl-9"
                            />
                        </form>

                        <FilterSelect
                            label="Status"
                            value={filters.status}
                            options={options.statuses}
                            onChange={(v) => apply({ status: v })}
                        />
                        <FilterSelect
                            label="Priority"
                            value={filters.priority}
                            options={options.priorities}
                            onChange={(v) => apply({ priority: v })}
                        />
                        <FilterSelect
                            label="Category"
                            value={filters.category}
                            options={options.categories}
                            onChange={(v) => apply({ category: v })}
                        />

                        {hasFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearFilters}
                            >
                                <X className="size-4" />
                                Clear
                            </Button>
                        )}
                    </CardContent>
                </Card>

                <Card className="overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[44%]">Issue</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Priority</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead className="w-12" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {list.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-sm text-muted-foreground"
                                    >
                                        No issues match your filters.{' '}
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="text-primary underline-offset-4 hover:underline"
                                        >
                                            Clear filters
                                        </button>
                                        .
                                    </TableCell>
                                </TableRow>
                            )}
                            {list.data.map((issue) => (
                                <TableRow
                                    key={issue.id}
                                    className="hover:bg-muted/40"
                                >
                                    <TableCell>
                                        <Link
                                            href={issues.show(issue.id).url}
                                            className="block"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="line-clamp-1 font-medium">
                                                    {issue.title}
                                                </span>
                                                {issue.is_escalated && (
                                                    <EscalatedBadge />
                                                )}
                                            </div>
                                            {issue.summary && (
                                                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                                                    {issue.summary}
                                                </p>
                                            )}
                                        </Link>
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={issue.status} />
                                    </TableCell>
                                    <TableCell>
                                        <PriorityBadge
                                            priority={issue.priority}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <CategoryBadge
                                            category={issue.category}
                                        />
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        {formatDate(issue.created_at)}
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="icon"
                                        >
                                            <Link
                                                href={issues.show(issue.id).url}
                                            >
                                                <ArrowRight className="size-4" />
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>

                {list.meta.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>
                            Showing {list.meta.from}–{list.meta.to} of{' '}
                            {list.meta.total}
                        </span>
                        <div className="flex gap-2">
                            {list.meta.links.map((link, i) => (
                                <Button
                                    key={`${link.label}-${i}`}
                                    asChild={Boolean(link.url)}
                                    disabled={!link.url}
                                    size="sm"
                                    variant={link.active ? 'default' : 'ghost'}
                                >
                                    {link.url ? (
                                        <Link
                                            href={link.url}
                                            preserveScroll
                                            preserveState
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    ) : (
                                        <span
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    )}
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

function FilterSelect({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string | null | undefined;
    options: { value: string; label: string }[];
    onChange: (value: string | null) => void;
}) {
    return (
        <Select
            value={value ?? ALL}
            onValueChange={(v) => onChange(v === ALL ? null : v)}
        >
            <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={label} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function StatCard({
    label,
    value,
    accent,
}: {
    label: string;
    value: number;
    accent?: 'blue' | 'violet' | 'red';
}) {
    const accentClass =
        accent === 'blue'
            ? 'text-blue-600 dark:text-blue-400'
            : accent === 'violet'
              ? 'text-violet-600 dark:text-violet-400'
              : accent === 'red'
                ? 'text-red-600 dark:text-red-400'
                : 'text-foreground';

    return (
        <Card>
            <CardContent className="pt-6">
                <p className="text-xs tracking-wide text-muted-foreground uppercase">
                    {label}
                </p>
                <p className={`mt-1 text-2xl font-semibold ${accentClass}`}>
                    {value}
                </p>
            </CardContent>
        </Card>
    );
}

function formatDate(iso: string | null): string {
    if (!iso) {
        return '—';
    }

    const date = new Date(iso);

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

IssuesIndex.layout = {
    breadcrumbs: [{ title: 'Issues', href: issues.index().url }],
};
