<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApiTokenController extends Controller
{
    public function index(Request $request): Response
    {
        $tokens = $request->user()->tokens()
            ->latest()
            ->get(['id', 'name', 'last_used_at', 'created_at'])
            ->map(fn ($token) => [
                'id' => $token->id,
                'name' => $token->name,
                'last_used_at' => $token->last_used_at?->toIso8601String(),
                'created_at' => $token->created_at?->toIso8601String(),
            ]);

        return Inertia::render('settings/api-tokens', [
            'tokens' => $tokens,
            'newToken' => $request->session()->get('newToken'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60'],
        ]);

        $token = $request->user()->createToken($data['name']);

        return redirect()
            ->route('api-tokens.index')
            ->with('newToken', [
                'name' => $data['name'],
                'plain_text' => $token->plainTextToken,
            ]);
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $request->user()->tokens()->whereKey($id)->delete();

        return redirect()
            ->route('api-tokens.index')
            ->with('success', 'Token revoked.');
    }
}
