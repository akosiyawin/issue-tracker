<?php

namespace App\Contracts;

use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Services\Summarizer\SummaryResult;

interface IssueSummarizer
{
    public function summarize(
        string $title,
        string $description,
        IssueCategory $category,
        IssuePriority $priority,
    ): SummaryResult;
}
