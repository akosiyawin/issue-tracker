import { Head, router, useForm } from '@inertiajs/react';
import { Check, Copy, KeyRound, Loader2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import apiTokens from '@/routes/api-tokens';

type Token = {
    id: number;
    name: string;
    last_used_at: string | null;
    created_at: string | null;
};

type NewToken = {
    name: string;
    plain_text: string;
};

type Props = {
    tokens: Token[];
    newToken: NewToken | null;
};

export default function ApiTokens({ tokens, newToken }: Props) {
    const form = useForm({ name: '' });
    const [copied, setCopied] = useState(false);
    const [tokenToRevoke, setTokenToRevoke] = useState<Token | null>(null);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(apiTokens.store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset('name'),
        });
    };

    const copy = () => {
        if (!newToken) {
            return;
        }

        navigator.clipboard.writeText(newToken.plain_text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const confirmRevoke = () => {
        if (!tokenToRevoke) {
            return;
        }

        router.delete(apiTokens.destroy(tokenToRevoke.id).url, {
            preserveScroll: true,
            onFinish: () => setTokenToRevoke(null),
        });
    };

    return (
        <>
            <Head title="API tokens" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="API tokens"
                    description="Personal access tokens for the JSON API at /api/issues."
                />

                {newToken && (
                    <Alert className="border-primary/30 bg-primary/5">
                        <AlertTitle className="flex items-center gap-2">
                            <KeyRound className="size-4" />
                            Token created — copy it now
                        </AlertTitle>
                        <AlertDescription className="space-y-3">
                            <p className="text-sm">
                                This is the only time the plain-text token is
                                shown. Save it somewhere safe.
                            </p>

                            <div className="flex items-center gap-2">
                                <code className="flex-1 rounded-md bg-background px-3 py-2 font-mono text-xs break-all">
                                    {newToken.plain_text}
                                </code>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={copy}
                                >
                                    {copied ? (
                                        <Check className="size-4" />
                                    ) : (
                                        <Copy className="size-4" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <form onSubmit={submit} className="space-y-3">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Token name</Label>
                        <div className="flex gap-2">
                            <Input
                                id="name"
                                name="name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="e.g. CLI on my laptop"
                                aria-invalid={Boolean(form.errors.name)}
                                className="max-w-sm"
                            />
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                Create token
                            </Button>
                        </div>
                        <InputError message={form.errors.name} />
                    </div>
                </form>

                <Separator />

                <div className="space-y-3">
                    <h3 className="text-sm font-medium">Existing tokens</h3>

                    {tokens.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            You haven't created any tokens yet.
                        </p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Last used</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead className="w-12" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tokens.map((token) => (
                                    <TableRow key={token.id}>
                                        <TableCell className="font-medium">
                                            {token.name}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {formatDate(token.last_used_at) ??
                                                'Never'}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {formatDate(token.created_at) ??
                                                '—'}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    setTokenToRevoke(token)
                                                }
                                                className="text-destructive hover:text-destructive"
                                                aria-label={`Revoke ${token.name}`}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </div>

            <Dialog
                open={tokenToRevoke !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setTokenToRevoke(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Revoke "{tokenToRevoke?.name}"?
                        </DialogTitle>
                        <DialogDescription>
                            Any clients using this token will stop working
                            immediately. This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setTokenToRevoke(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={confirmRevoke}
                        >
                            <Trash2 className="size-4" />
                            Revoke token
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function formatDate(iso: string | null): string | null {
    if (!iso) {
        return null;
    }

    return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

ApiTokens.layout = {
    breadcrumbs: [{ title: 'API tokens', href: apiTokens.index().url }],
};
