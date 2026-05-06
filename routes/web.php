<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\IssueController;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;

Route::inertia('/', 'welcome', [
    'canRegister' => Features::enabled(Features::registration()),
])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::resource('issues', IssueController::class);
});

require __DIR__.'/settings.php';
