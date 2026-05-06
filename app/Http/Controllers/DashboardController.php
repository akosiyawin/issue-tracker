<?php

namespace App\Http\Controllers;

use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use App\Models\Issue;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const TREND_DAYS = 14;

    public function __invoke(): Response
    {
        return Inertia::render('dashboard', [
            'kpis' => $this->kpis(),
            'statusCounts' => $this->countsByEnum('status', IssueStatus::cases()),
            'priorityCounts' => $this->countsByEnum('priority', IssuePriority::cases()),
            'categoryCounts' => $this->countsByEnum('category', IssueCategory::cases()),
            'trend' => $this->trend(),
            'escalated' => $this->escalatedIssues(),
        ]);
    }

    /**
     * @return array<string, int|float|null>
     */
    private function kpis(): array
    {
        $weekAgo = now()->subDays(7);

        $resolvedThisWeek = Issue::whereNotNull('resolved_at')
            ->where('resolved_at', '>=', $weekAgo)
            ->count();

        $createdThisWeek = Issue::where('created_at', '>=', $weekAgo)->count();

        // Average hours from creation to resolution, across all resolved issues.
        $avgHours = Issue::whereNotNull('resolved_at')
            ->select(DB::raw('AVG((julianday(resolved_at) - julianday(created_at)) * 24.0) as avg_hours'))
            ->value('avg_hours');

        // Escalation count is computed in PHP (the rule lives on the model accessor).
        $activeStatuses = [IssueStatus::Open->value, IssueStatus::InProgress->value];
        $escalated = Issue::whereIn('status', $activeStatuses)
            ->where(function ($q) {
                $q->where('priority', IssuePriority::Critical->value)
                    ->orWhere(function ($q) {
                        $q->where('priority', IssuePriority::High->value)
                            ->where('created_at', '<', now()->subHours(IssuePriority::High->slaHours()));
                    })
                    ->orWhere(function ($q) {
                        $q->where('priority', IssuePriority::Medium->value)
                            ->where('created_at', '<', now()->subHours(IssuePriority::Medium->slaHours()));
                    })
                    ->orWhere(function ($q) {
                        $q->where('priority', IssuePriority::Low->value)
                            ->where('created_at', '<', now()->subHours(IssuePriority::Low->slaHours()));
                    });
            })
            ->count();

        return [
            'total' => Issue::count(),
            'active' => Issue::whereIn('status', $activeStatuses)->count(),
            'escalated' => $escalated,
            'resolved_this_week' => $resolvedThisWeek,
            'created_this_week' => $createdThisWeek,
            'avg_resolution_hours' => $avgHours !== null ? round((float) $avgHours, 1) : null,
        ];
    }

    /**
     * @param  array<int, \BackedEnum&IssueStatus|IssuePriority|IssueCategory>  $cases
     * @return array<int, array{value: string, label: string, count: int}>
     */
    private function countsByEnum(string $column, array $cases): array
    {
        $counts = Issue::query()
            ->select($column, DB::raw('count(*) as total'))
            ->groupBy($column)
            ->pluck('total', $column);

        return array_map(
            fn ($case) => [
                'value' => $case->value,
                'label' => $case->label(),
                'count' => (int) ($counts[$case->value] ?? 0),
            ],
            $cases,
        );
    }

    /**
     * Daily created/resolved counts over the last TREND_DAYS days.
     *
     * @return array<int, array{date: string, created: int, resolved: int}>
     */
    private function trend(): array
    {
        $since = now()->subDays(self::TREND_DAYS - 1)->startOfDay();

        $created = Issue::query()
            ->where('created_at', '>=', $since)
            ->select(DB::raw("strftime('%Y-%m-%d', created_at) as day"), DB::raw('count(*) as total'))
            ->groupBy('day')
            ->pluck('total', 'day');

        $resolved = Issue::query()
            ->whereNotNull('resolved_at')
            ->where('resolved_at', '>=', $since)
            ->select(DB::raw("strftime('%Y-%m-%d', resolved_at) as day"), DB::raw('count(*) as total'))
            ->groupBy('day')
            ->pluck('total', 'day');

        $days = [];
        for ($offset = self::TREND_DAYS - 1; $offset >= 0; $offset--) {
            $key = now()->subDays($offset)->toDateString();
            $days[] = [
                'date' => $key,
                'created' => (int) ($created[$key] ?? 0),
                'resolved' => (int) ($resolved[$key] ?? 0),
            ];
        }

        return $days;
    }

    /**
     * Currently escalated issues (computed via the model accessor).
     *
     * @return array<int, array<string, mixed>>
     */
    private function escalatedIssues(): array
    {
        return Issue::query()
            ->with('user:id,name')
            ->whereIn('status', [IssueStatus::Open->value, IssueStatus::InProgress->value])
            ->whereIn('priority', [IssuePriority::High->value, IssuePriority::Critical->value])
            ->latest('created_at')
            ->get()
            ->filter(fn (Issue $issue) => $issue->is_escalated)
            ->take(8)
            ->map(fn (Issue $issue) => [
                'id' => $issue->id,
                'title' => $issue->title,
                'priority' => [
                    'value' => $issue->priority->value,
                    'label' => $issue->priority->label(),
                ],
                'status' => [
                    'value' => $issue->status->value,
                    'label' => $issue->status->label(),
                ],
                'submitter' => $issue->user?->name,
                'created_at' => $issue->created_at?->toIso8601String(),
                'age_hours' => $issue->created_at?->diffInHours(now()),
            ])
            ->values()
            ->all();
    }
}
