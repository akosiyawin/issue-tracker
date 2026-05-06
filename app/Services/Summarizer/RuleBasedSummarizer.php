<?php

namespace App\Services\Summarizer;

use App\Contracts\IssueSummarizer;
use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use Illuminate\Support\Str;

/**
 * Deterministic summarizer used when no LLM is configured (or as a fallback when
 * an LLM call fails). Generates a tight one-line summary by picking the strongest
 * sentence from the description, plus a category- and signal-driven next action.
 */
class RuleBasedSummarizer implements IssueSummarizer
{
    /**
     * Keyword signals that, when present in the description, sharpen the
     * suggested next action beyond the category default.
     *
     * @var array<int, array{keywords: array<int, string>, action: string}>
     */
    private const SIGNALS = [
        ['keywords' => ['login', 'sign in', 'auth', 'password', '2fa', 'mfa'], 'action' => 'Reproduce the auth flow against staging, then check recent auth-service deploys and session/token logs for regressions.'],
        ['keywords' => ['500', 'exception', 'stack trace', 'fatal', 'crash'], 'action' => 'Pull the matching exception from the error log, identify the failing line, and roll back the suspected deploy if the error started after a release.'],
        ['keywords' => ['slow', 'timeout', 'latency', 'lag', 'performance'], 'action' => 'Capture a query/profile trace for the affected endpoint and check for missing indexes or N+1 queries.'],
        ['keywords' => ['email', 'smtp', 'deliver', 'spam', 'bounce'], 'action' => 'Verify SPF, DKIM and DMARC records, then inspect the mail provider logs for delivery failures or rate limits.'],
        ['keywords' => ['refund', 'duplicate charge', 'double charge', 'chargeback'], 'action' => 'Confirm the duplicate in the payment provider dashboard, issue the refund, and reach out to the customer with a confirmation.'],
        ['keywords' => ['data loss', 'missing data', 'corrupted', 'wrong total'], 'action' => 'Snapshot affected records before changes, identify the source of divergence, and prepare a backfill or correction script.'],
        ['keywords' => ['ssl', 'tls', 'certificate', 'cert expired'], 'action' => 'Check certificate validity and renewal automation; rotate or reissue the cert immediately if it has expired.'],
        ['keywords' => ['breach', 'leak', 'unauthorized', 'attack', 'suspicious login'], 'action' => 'Treat as a security incident: isolate affected accounts, rotate credentials, and notify the security lead before further action.'],
        ['keywords' => ['import', 'export', 'csv', 'bulk'], 'action' => 'Confirm the supported import format and either point the user to docs or run the import on their behalf with a validation pass.'],
    ];

    /**
     * Default next action per category when no specific signal is detected.
     */
    private const CATEGORY_DEFAULTS = [
        'bug' => 'Reproduce the bug locally, capture exact steps and a stack trace, and assign to the owning team for a fix.',
        'feature' => 'Triage with product, decide whether to add to the backlog, and follow up with the requester on the outcome.',
        'support' => 'Reach out to the reporter with a clarifying question or pointer to documentation, then close once resolved.',
        'billing' => 'Verify the affected charges in the payment provider, correct the discrepancy, and notify the customer.',
        'security' => 'Triage as a security incident: contain the issue, rotate any exposed credentials, and notify the security lead.',
        'performance' => 'Profile the affected request, identify the bottleneck, and create a follow-up ticket with a fix proposal.',
        'other' => 'Triage with the on-call engineer to assign an owner and a target priority.',
    ];

    public function summarize(
        string $title,
        string $description,
        IssueCategory $category,
        IssuePriority $priority,
    ): SummaryResult {
        $summary = $this->buildSummary($title, $description, $priority);
        $nextAction = $this->buildNextAction($description, $category, $priority);

        return new SummaryResult($summary, $nextAction, 'rules');
    }

    private function buildSummary(string $title, string $description, IssuePriority $priority): string
    {
        $cleanedDescription = Str::squish($description);
        $firstSentence = Str::of($cleanedDescription)->before('.')->trim()->toString();

        if ($firstSentence === '' || mb_strlen($firstSentence) > 220) {
            $firstSentence = Str::limit($cleanedDescription, 200, '…');
        }

        $prefix = match ($priority) {
            IssuePriority::Critical => '[CRITICAL] ',
            IssuePriority::High => '[High priority] ',
            default => '',
        };

        return $prefix.Str::squish($title.': '.$firstSentence);
    }

    private function buildNextAction(string $description, IssueCategory $category, IssuePriority $priority): string
    {
        $haystack = mb_strtolower($description);

        foreach (self::SIGNALS as $signal) {
            foreach ($signal['keywords'] as $keyword) {
                if (str_contains($haystack, $keyword)) {
                    return $this->withPriorityCue($signal['action'], $priority);
                }
            }
        }

        $default = self::CATEGORY_DEFAULTS[$category->value] ?? self::CATEGORY_DEFAULTS['other'];

        return $this->withPriorityCue($default, $priority);
    }

    private function withPriorityCue(string $action, IssuePriority $priority): string
    {
        return match ($priority) {
            IssuePriority::Critical => 'Page the on-call engineer now. '.$action,
            IssuePriority::High => 'Acknowledge within the hour. '.$action,
            default => $action,
        };
    }
}
