<?php

namespace Database\Factories;

use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Issue>
 */
class IssueFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(6),
            'description' => fake()->paragraphs(2, true),
            'priority' => fake()->randomElement(IssuePriority::cases()),
            'category' => fake()->randomElement(IssueCategory::cases()),
            'status' => fake()->randomElement(IssueStatus::cases()),
        ];
    }

    public function open(): static
    {
        return $this->state(['status' => IssueStatus::Open]);
    }

    public function critical(): static
    {
        return $this->state(['priority' => IssuePriority::Critical]);
    }

    public function overdue(): static
    {
        return $this->state(fn () => [
            'status' => IssueStatus::Open,
            'priority' => IssuePriority::High,
            'created_at' => now()->subDays(3),
            'updated_at' => now()->subDays(3),
        ]);
    }
}
