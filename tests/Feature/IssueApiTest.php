<?php

use App\Models\Issue;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('rejects unauthenticated API requests', function () {
    $this->getJson('/api/issues')->assertUnauthorized();
});

it('lists issues filtered by priority', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    Issue::factory()->count(2)->for($user)->create(['priority' => 'high']);
    Issue::factory()->count(3)->for($user)->create(['priority' => 'low']);

    $response = $this->getJson('/api/issues?priority=high');

    $response->assertOk();
    expect($response->json('meta.total'))->toBe(2);
    expect($response->json('data'))->each->toHaveKey('is_escalated');
});

it('rejects creation with missing required fields', function () {
    Sanctum::actingAs(User::factory()->create());

    $response = $this->postJson('/api/issues', ['title' => 'x']);

    $response->assertStatus(422)
        ->assertJsonValidationErrors([
            'title',
            'description',
            'priority',
            'category',
        ]);
});

it('creates an issue and generates a summary via the rules fallback', function () {
    config(['services.openai.api_key' => null]);
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $response = $this->postJson('/api/issues', [
        'title' => 'Login flow returns 500 after deploy',
        'description' => 'After the 14:00 deploy, /login returns 500 for a chunk of users. Stack trace points at AuthController.',
        'priority' => 'critical',
        'category' => 'bug',
    ]);

    $response->assertStatus(201);
    expect($response->json('data.summary_source'))->toBe('rules');
    expect($response->json('data.summary'))->toContain('CRITICAL');
    expect($response->json('data.next_action'))->toContain('on-call');
    expect($response->json('data.is_escalated'))->toBeTrue();
    expect($response->json('data.user_id'))->toBe($user->id);
    expect($response->json('data.submitter.id'))->toBe($user->id);
});

it('ignores user_id supplied in the request body', function () {
    config(['services.openai.api_key' => null]);
    $user = User::factory()->create();
    $other = User::factory()->create();
    Sanctum::actingAs($user);

    $response = $this->postJson('/api/issues', [
        'title' => 'Spoof attempt',
        'description' => 'Attempting to set user_id from the request body — should be ignored.',
        'priority' => 'low',
        'category' => 'support',
        'user_id' => $other->id,
    ]);

    $response->assertStatus(201);
    expect($response->json('data.user_id'))->toBe($user->id);
});

it('updates an issue and stamps resolved_at when status moves to resolved', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);
    $issue = Issue::factory()->for($user)->open()->create();

    $response = $this->patchJson("/api/issues/{$issue->id}", [
        'status' => 'resolved',
    ]);

    $response->assertOk();
    expect($response->json('data.status.value'))->toBe('resolved');
    expect($response->json('data.resolved_at'))->not->toBeNull();
});

it('regenerates the summary only when summary-driving fields change', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);
    $issue = Issue::factory()->for($user)->create([
        'summary' => 'old summary',
        'summary_source' => 'rules',
    ]);

    $this->patchJson("/api/issues/{$issue->id}", ['status' => 'in_progress'])
        ->assertOk();

    expect($issue->fresh()->summary)->toBe('old summary');

    $this->patchJson("/api/issues/{$issue->id}", [
        'description' => 'A completely different and much longer description for the issue at hand.',
    ])->assertOk();

    expect($issue->fresh()->summary)->not->toBe('old summary');
});
