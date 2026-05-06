<?php

namespace App\Providers;

use App\Contracts\IssueSummarizer;
use App\Services\Summarizer\OpenAiSummarizer;
use App\Services\Summarizer\RuleBasedSummarizer;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(RuleBasedSummarizer::class);

        $this->app->singleton(IssueSummarizer::class, function ($app) {
            $apiKey = config('services.openai.api_key');

            if (! is_string($apiKey) || $apiKey === '') {
                return $app->make(RuleBasedSummarizer::class);
            }

            return new OpenAiSummarizer(
                fallback: $app->make(RuleBasedSummarizer::class),
                apiKey: $apiKey,
                model: (string) config('services.openai.model', 'gpt-4o-mini'),
            );
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
