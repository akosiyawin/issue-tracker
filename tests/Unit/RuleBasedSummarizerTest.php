<?php

use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Services\Summarizer\RuleBasedSummarizer;

it('produces a one-line summary from the title and first sentence', function () {
    $summary = (new RuleBasedSummarizer)->summarize(
        'Checkout fails on Safari',
        'Customers report that the checkout button is unresponsive on Safari 17. The console shows a CSP violation. We have not seen it on Chrome or Firefox.',
        IssueCategory::Bug,
        IssuePriority::Medium,
    );

    expect($summary->source)->toBe('rules');
    expect($summary->summary)->toContain('Checkout fails on Safari');
    expect($summary->summary)->toContain('Customers report');
    expect($summary->summary)->not->toContain('CSP violation'); // first sentence only
});

it('chooses an auth-specific next action when keywords are present', function () {
    $summary = (new RuleBasedSummarizer)->summarize(
        'Password reset broken',
        'Users cannot complete the password reset flow — the 2fa step fails with a 500.',
        IssueCategory::Bug,
        IssuePriority::High,
    );

    expect($summary->nextAction)->toContain('Acknowledge within the hour');
    expect($summary->nextAction)->toMatch('/auth|session|token/i');
});

it('falls back to the category default when no signal keyword matches', function () {
    $summary = (new RuleBasedSummarizer)->summarize(
        'Custom domain support',
        'It would be nice if we could let teams set up their own vanity domain for their workspace.',
        IssueCategory::Feature,
        IssuePriority::Low,
    );

    expect($summary->nextAction)->toContain('product');
    expect($summary->nextAction)->not->toContain('on-call');
});

it('flags critical priority with a [CRITICAL] prefix and on-call cue', function () {
    $summary = (new RuleBasedSummarizer)->summarize(
        'Database is down',
        'Primary RDS instance has stopped responding. All writes are failing.',
        IssueCategory::Bug,
        IssuePriority::Critical,
    );

    expect($summary->summary)->toStartWith('[CRITICAL] ');
    expect($summary->nextAction)->toStartWith('Page the on-call engineer');
});
