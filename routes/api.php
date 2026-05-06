<?php

use App\Http\Controllers\Api\IssueController;
use Illuminate\Support\Facades\Route;

Route::name('api.')->middleware('auth:sanctum')->group(function () {
    Route::apiResource('issues', IssueController::class);
});
