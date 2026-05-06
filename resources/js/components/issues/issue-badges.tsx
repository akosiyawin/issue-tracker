import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { IssueOption } from '@/types/issue';

const PRIORITY_STYLES: Record<string, string> = {
    low: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    medium: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    high: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    critical: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
};

const STATUS_STYLES: Record<string, string> = {
    open: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    in_progress:
        'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    resolved:
        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    closed: 'border-muted-foreground/30 bg-muted text-muted-foreground',
};

export function PriorityBadge({ priority }: { priority: IssueOption }) {
    return (
        <Badge
            variant="outline"
            className={cn('font-medium', PRIORITY_STYLES[priority.value])}
        >
            {priority.label}
        </Badge>
    );
}

export function StatusBadge({ status }: { status: IssueOption }) {
    return (
        <Badge
            variant="outline"
            className={cn('font-medium', STATUS_STYLES[status.value])}
        >
            {status.label}
        </Badge>
    );
}

export function CategoryBadge({ category }: { category: IssueOption }) {
    return (
        <Badge variant="secondary" className="font-medium">
            {category.label}
        </Badge>
    );
}

export function EscalatedBadge() {
    return (
        <Badge
            variant="outline"
            className="gap-1 border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
        >
            <AlertTriangle className="size-3" />
            Escalated
        </Badge>
    );
}
