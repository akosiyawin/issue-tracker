<?php

namespace App\Models;

use App\Enums\IssueCategory;
use App\Enums\IssuePriority;
use App\Enums\IssueStatus;
use Database\Factories\IssueFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'title',
    'description',
    'priority',
    'category',
    'status',
    'summary',
    'next_action',
    'summary_source',
    'resolved_at',
])]
class Issue extends Model
{
    /** @use HasFactory<IssueFactory> */
    use HasFactory;

    protected $attributes = [
        'status' => 'open',
    ];

    protected $appends = ['is_escalated'];

    protected function casts(): array
    {
        return [
            'priority' => IssuePriority::class,
            'category' => IssueCategory::class,
            'status' => IssueStatus::class,
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * An issue is escalated when an active issue has been open longer than its
     * priority's SLA window. Critical issues escalate immediately.
     */
    protected function isEscalated(): Attribute
    {
        return Attribute::make(
            get: function (): bool {
                if (! $this->status || ! $this->priority || ! $this->created_at) {
                    return false;
                }

                if (! $this->status->isActive()) {
                    return false;
                }

                if ($this->priority === IssuePriority::Critical) {
                    return true;
                }

                return $this->created_at->lt(
                    now()->subHours($this->priority->slaHours()),
                );
            },
        )->shouldCache();
    }
}
