<?php

use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;

uses(RefreshDatabase::class);

it('renders the dashboard with reporting payloads', function () {
    $user = User::factory()->create();
    Issue::factory()->for($user)->count(2)->create([
        'priority' => IssuePriority::Critical,
        'status' => IssueStatus::Open,
    ]);
    Issue::factory()->for($user)->count(3)->create([
        'priority' => IssuePriority::Low,
        'status' => IssueStatus::Resolved,
        'resolved_at' => now()->subDays(2),
    ]);

    $this->actingAs($user)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(
            fn (AssertableInertia $page) => $page
                ->component('dashboard')
                ->has('kpis.total')
                ->has('kpis.escalated')
                ->has('kpis.resolved_this_week')
                ->has('statusCounts', 4)
                ->has('priorityCounts', 4)
                ->has('categoryCounts', 7)
                ->has('trend', 14)
                ->has('escalated'),
        );
});

it('counts escalated critical open issues', function () {
    $user = User::factory()->create();

    Issue::factory()->for($user)->create([
        'priority' => IssuePriority::Critical,
        'status' => IssueStatus::Open,
    ]);
    Issue::factory()->for($user)->create([
        'priority' => IssuePriority::Low,
        'status' => IssueStatus::Open,
    ]);

    $this->actingAs($user)
        ->get('/dashboard')
        ->assertInertia(
            fn (AssertableInertia $page) => $page
                ->where('kpis.escalated', 1),
        );
});
