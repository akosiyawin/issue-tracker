<?php

namespace App\Actions\Issues;

use App\Contracts\IssueSummarizer;
use App\Enums\IssueStatus;
use App\Models\Issue;
use App\Models\User;

/**
 * Centralizes the create/update logic for an issue so the web (Inertia) and API
 * controllers share the same behavior — including (re-)generating the AI/rules
 * summary when the inputs that drive it actually change.
 */
class UpsertIssue
{
    public function __construct(private readonly IssueSummarizer $summarizer) {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function create(array $attributes, User $submitter): Issue
    {
        $issue = new Issue($attributes);
        $issue->user()->associate($submitter);

        $this->applyResolvedAt($issue);
        $this->regenerateSummary($issue);

        $issue->save();

        return $issue;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function update(Issue $issue, array $attributes): Issue
    {
        $shouldRegenerate = $this->shouldRegenerateSummary($issue, $attributes);

        $issue->fill($attributes);
        $this->applyResolvedAt($issue);

        if ($shouldRegenerate) {
            $this->regenerateSummary($issue);
        }

        $issue->save();

        return $issue;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function shouldRegenerateSummary(Issue $issue, array $attributes): bool
    {
        foreach (['title', 'description', 'category', 'priority'] as $field) {
            if (! array_key_exists($field, $attributes)) {
                continue;
            }

            $current = $issue->getAttribute($field);
            $current = $current instanceof \BackedEnum ? $current->value : $current;
            $incoming = $attributes[$field];
            $incoming = $incoming instanceof \BackedEnum ? $incoming->value : $incoming;

            if ($current !== $incoming) {
                return true;
            }
        }

        return false;
    }

    private function regenerateSummary(Issue $issue): void
    {
        $result = $this->summarizer->summarize(
            $issue->title,
            $issue->description,
            $issue->category,
            $issue->priority,
        );

        $issue->summary = $result->summary;
        $issue->next_action = $result->nextAction;
        $issue->summary_source = $result->source;
    }

    private function applyResolvedAt(Issue $issue): void
    {
        $isClosing = in_array($issue->status, [IssueStatus::Resolved, IssueStatus::Closed], true);

        if ($isClosing && $issue->resolved_at === null) {
            $issue->resolved_at = now();
        }

        if (! $isClosing) {
            $issue->resolved_at = null;
        }
    }
}
