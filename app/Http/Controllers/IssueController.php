<?php

namespace App\Http\Controllers;

use App\Actions\Issues\UpsertIssue;
use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use App\Http\Requests\StoreIssueRequest;
use App\Http\Requests\UpdateIssueRequest;
use App\Http\Resources\IssueResource;
use App\Models\Issue;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class IssueController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->validateFilters($request);

        $issues = Issue::query()
            ->with('user:id,name,email')
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['priority'] ?? null, fn ($q, $priority) => $q->where('priority', $priority))
            ->when($filters['category'] ?? null, fn ($q, $category) => $q->where('category', $category))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('issues/index', [
            'issues' => IssueResource::collection($issues),
            'filters' => $filters,
            'options' => $this->options(),
            'stats' => $this->stats(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('issues/create', [
            'options' => $this->options(),
        ]);
    }

    public function store(StoreIssueRequest $request, UpsertIssue $upsert): RedirectResponse
    {
        $issue = $upsert->create($request->validated(), $request->user());

        return redirect()
            ->route('issues.show', $issue)
            ->with('success', 'Issue submitted. Summary generated.');
    }

    public function show(Issue $issue): Response
    {
        $issue->load('user:id,name,email');

        return Inertia::render('issues/show', [
            'issue' => (new IssueResource($issue))->resolve(),
        ]);
    }

    public function edit(Issue $issue): Response
    {
        $issue->load('user:id,name,email');

        return Inertia::render('issues/edit', [
            'issue' => (new IssueResource($issue))->resolve(),
            'options' => $this->options(),
        ]);
    }

    public function update(UpdateIssueRequest $request, Issue $issue, UpsertIssue $upsert): RedirectResponse
    {
        $upsert->update($issue, $request->validated());

        return redirect()
            ->route('issues.show', $issue)
            ->with('success', 'Issue updated.');
    }

    public function destroy(Issue $issue): RedirectResponse
    {
        $issue->delete();

        return redirect()
            ->route('issues.index')
            ->with('success', 'Issue deleted.');
    }

    /**
     * @return array{status: ?string, priority: ?string, category: ?string, search: ?string}
     */
    private function validateFilters(Request $request): array
    {
        return $request->validate([
            'status' => ['nullable', Rule::enum(IssueStatus::class)],
            'priority' => ['nullable', Rule::enum(IssuePriority::class)],
            'category' => ['nullable', Rule::enum(IssueCategory::class)],
            'search' => ['nullable', 'string', 'max:255'],
        ]);
    }

    private function options(): array
    {
        return [
            'statuses' => IssueStatus::options(),
            'priorities' => IssuePriority::options(),
            'categories' => IssueCategory::options(),
        ];
    }

    private function stats(): array
    {
        $issues = Issue::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return [
            'total' => Issue::count(),
            'open' => (int) ($issues[IssueStatus::Open->value] ?? 0),
            'in_progress' => (int) ($issues[IssueStatus::InProgress->value] ?? 0),
            'resolved' => (int) ($issues[IssueStatus::Resolved->value] ?? 0),
            'escalated' => Issue::query()
                ->whereIn('status', [IssueStatus::Open->value, IssueStatus::InProgress->value])
                ->where(function ($q) {
                    $q->where('priority', IssuePriority::Critical->value)
                        ->orWhere(function ($q) {
                            $q->where('priority', IssuePriority::High->value)
                                ->where('created_at', '<', now()->subHours(IssuePriority::High->slaHours()));
                        });
                })
                ->count(),
        ];
    }
}
