<?php

namespace App\Services\Summarizer;

use App\Contracts\IssueSummarizer;
use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * OpenAI-backed summarizer. Calls the chat completions API and asks for a
 * strict JSON response. Any failure (no key, network error, malformed
 * response) silently delegates to the rule-based summarizer so the user
 * always gets a useful answer.
 */
class OpenAiSummarizer implements IssueSummarizer
{
    public function __construct(
        private readonly RuleBasedSummarizer $fallback,
        private readonly string $apiKey,
        private readonly string $model = 'gpt-4o-mini',
        private readonly int $timeoutSeconds = 15,
    ) {}

    public function summarize(
        string $title,
        string $description,
        IssueCategory $category,
        IssuePriority $priority,
    ): SummaryResult {
        try {
            $response = Http::withToken($this->apiKey)
                ->timeout($this->timeoutSeconds)
                ->acceptJson()
                ->post('https://api.openai.com/v1/chat/completions', [
                    'model' => $this->model,
                    'temperature' => 0.2,
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => $this->systemPrompt(),
                        ],
                        [
                            'role' => 'user',
                            'content' => $this->userPrompt($title, $description, $category, $priority),
                        ],
                    ],
                ]);

            if ($response->failed()) {
                Log::warning('OpenAI summarizer request failed', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return $this->fallback->summarize($title, $description, $category, $priority);
            }

            $content = $response->json('choices.0.message.content');

            if (! is_string($content)) {
                return $this->fallback->summarize($title, $description, $category, $priority);
            }

            $parsed = json_decode($content, true, flags: JSON_THROW_ON_ERROR);

            $summary = trim((string) ($parsed['summary'] ?? ''));
            $nextAction = trim((string) ($parsed['next_action'] ?? ''));

            if ($summary === '' || $nextAction === '') {
                return $this->fallback->summarize($title, $description, $category, $priority);
            }

            return new SummaryResult($summary, $nextAction, 'llm');
        } catch (Throwable $e) {
            Log::warning('OpenAI summarizer exception, falling back to rules', [
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);

            return $this->fallback->summarize($title, $description, $category, $priority);
        }
    }

    private function systemPrompt(): string
    {
        return <<<'PROMPT'
        You are a triage assistant for a support and operations team.
        Given an incoming issue, produce a JSON object with two fields:
          - "summary": a single sentence (max 200 characters) capturing what the issue actually is.
          - "next_action": one concrete next step a triaging engineer should take, written in the imperative.
        Be specific. Reference signals from the description (error codes, customer impact, affected systems) when relevant. Do not invent facts that are not in the description.
        Respond with JSON only, no prose, no markdown.
        PROMPT;
    }

    private function userPrompt(
        string $title,
        string $description,
        IssueCategory $category,
        IssuePriority $priority,
    ): string {
        return collect([
            'Category: '.$category->label(),
            'Priority: '.$priority->label(),
            'Title: '.$title,
            'Description:',
            $description,
        ])->implode("\n");
    }
}
