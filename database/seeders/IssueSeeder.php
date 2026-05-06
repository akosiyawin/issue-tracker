<?php

namespace Database\Seeders;

use App\Contracts\IssueSummarizer;
use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Database\Seeder;

class IssueSeeder extends Seeder
{
    public function run(): void
    {
        $samples = [
            [
                'title' => 'Login page returns 500 error after password reset',
                'description' => 'Several users are reporting a 500 Internal Server Error on the /login route immediately after completing a password reset. The error appears to occur on the first POST submission. Logs show a NullReferenceException in AuthController. Affects roughly 12 customers in the last hour. Reproduces in Chrome and Safari on the production environment.',
                'priority' => IssuePriority::Critical,
                'category' => IssueCategory::Bug,
                'status' => IssueStatus::Open,
                'created_at' => now()->subHours(6),
            ],
            [
                'title' => 'Invoice export shows wrong totals for multi-currency accounts',
                'description' => 'When exporting invoices to CSV for accounts that bill in more than one currency, the totals column sums all amounts as if they were USD. Customer in EU reports their EUR transactions are being added to a USD subtotal, producing inflated numbers in their reports.',
                'priority' => IssuePriority::High,
                'category' => IssueCategory::Billing,
                'status' => IssueStatus::InProgress,
                'created_at' => now()->subDays(2),
            ],
            [
                'title' => 'Add dark mode toggle to user settings',
                'description' => 'Multiple users have requested a dark mode option in the application. Should respect system preferences by default and persist user choice. Low urgency, would be a nice quality-of-life improvement.',
                'priority' => IssuePriority::Low,
                'category' => IssueCategory::Feature,
                'status' => IssueStatus::Open,
                'created_at' => now()->subDays(5),
            ],
            [
                'title' => 'Suspicious login attempts from IP range 45.142.x.x',
                'description' => 'Security team noticed an unusual spike in failed login attempts targeting admin accounts from a single subnet over the past 12 hours. No accounts have been compromised yet, but the rate is 10x our normal background noise. Need to investigate and likely block the range.',
                'priority' => IssuePriority::Critical,
                'category' => IssueCategory::Security,
                'status' => IssueStatus::InProgress,
                'created_at' => now()->subHours(2),
            ],
            [
                'title' => 'Dashboard loads slowly for accounts with >10k records',
                'description' => 'Dashboard takes 8-12 seconds to fully render for power users. The slow query appears to be the recent activity feed which does not use the existing index on created_at. Should add a composite index or paginate the query.',
                'priority' => IssuePriority::Medium,
                'category' => IssueCategory::Performance,
                'status' => IssueStatus::Open,
                'created_at' => now()->subDay(),
            ],
            [
                'title' => 'How do I bulk-import users from CSV?',
                'description' => 'New customer is onboarding and asking how to import their existing 2000-user list. They have a CSV exported from their old tool. Want to know if we have a bulk import feature or if they need to use the API.',
                'priority' => IssuePriority::Low,
                'category' => IssueCategory::Support,
                'status' => IssueStatus::Resolved,
                'resolved_at' => now()->subHours(3),
                'created_at' => now()->subDay(),
            ],
            [
                'title' => 'Email notifications not delivered to gmail addresses',
                'description' => 'Outbound notification emails are being silently dropped for @gmail.com recipients since this morning. Mailgun logs show "delivered" but recipients report nothing arrives, not even in spam. Possibly a SPF/DKIM regression after yesterday\'s DNS change.',
                'priority' => IssuePriority::High,
                'category' => IssueCategory::Bug,
                'status' => IssueStatus::Open,
                'created_at' => now()->subHours(8),
            ],
            [
                'title' => 'Refund request: duplicate charge on order #4421',
                'description' => 'Customer was charged twice for the same order due to a checkout retry. Both charges show in Stripe. Need to refund one of them and follow up with the customer to confirm.',
                'priority' => IssuePriority::Medium,
                'category' => IssueCategory::Billing,
                'status' => IssueStatus::Open,
                'created_at' => now()->subHours(4),
            ],
        ];

        $summarizer = app(IssueSummarizer::class);
        $user = User::firstOrFail();

        foreach ($samples as $data) {
            $createdAt = $data['created_at'] ?? now();
            unset($data['created_at']);

            $issue = Issue::make($data);
            $issue->user()->associate($user);

            $result = $summarizer->summarize(
                $issue->title,
                $issue->description,
                $issue->category,
                $issue->priority,
            );

            $issue->summary = $result->summary;
            $issue->next_action = $result->nextAction;
            $issue->summary_source = $result->source;
            $issue->created_at = $createdAt;
            $issue->updated_at = $createdAt;
            $issue->save();
        }

        Issue::factory()->count(5)->for($user)->create();
    }
}
