<?php

namespace App\Services\Summarizer;

readonly class SummaryResult
{
    public function __construct(
        public string $summary,
        public string $nextAction,
        public string $source,
    ) {}
}
