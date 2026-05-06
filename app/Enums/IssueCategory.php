<?php

namespace App\Enums;

enum IssueCategory: string
{
    case Bug = 'bug';
    case Feature = 'feature';
    case Support = 'support';
    case Billing = 'billing';
    case Security = 'security';
    case Performance = 'performance';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Bug => 'Bug',
            self::Feature => 'Feature Request',
            self::Support => 'Support',
            self::Billing => 'Billing',
            self::Security => 'Security',
            self::Performance => 'Performance',
            self::Other => 'Other',
        };
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $case) => ['value' => $case->value, 'label' => $case->label()],
            self::cases(),
        );
    }
}
