import { useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { IssueOptions, IssueRecord } from '@/types/issue';

type FormData = {
    title: string;
    description: string;
    priority: string;
    category: string;
    status: string;
};

type Props = {
    options: IssueOptions;
    issue?: IssueRecord;
    submitUrl: string;
    method: 'post' | 'patch';
    submitLabel: string;
    showStatus?: boolean;
    onCancel?: () => void;
    cancelHref?: string;
};

export function IssueForm({
    options,
    issue,
    submitUrl,
    method,
    submitLabel,
    showStatus = false,
    cancelHref,
}: Props) {
    const initial: FormData = {
        title: issue?.title ?? '',
        description: issue?.description ?? '',
        priority: issue?.priority.value ?? 'medium',
        category: issue?.category.value ?? 'support',
        status: issue?.status.value ?? 'open',
    };

    const form = useForm<FormData>(initial);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.submit(method, submitUrl, {
            preserveScroll: true,
        });
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-2">
                <Label htmlFor="title">
                    Title <span className="text-destructive">*</span>
                </Label>

                <Input
                    id="title"
                    name="title"
                    value={form.data.title}
                    onChange={(e) => form.setData('title', e.target.value)}
                    placeholder="Short description of the issue"
                    aria-invalid={Boolean(form.errors.title)}
                    autoFocus
                />

                <InputError message={form.errors.title} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">
                    Description <span className="text-destructive">*</span>
                </Label>

                <Textarea
                    id="description"
                    name="description"
                    value={form.data.description}
                    onChange={(e) =>
                        form.setData('description', e.target.value)
                    }
                    placeholder="What happened, who is affected, what have you already tried? The more concrete, the better the AI summary."
                    rows={8}
                    aria-invalid={Boolean(form.errors.description)}
                    className="h-24"
                />

                <InputError message={form.errors.description} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="priority">Priority</Label>

                    <Select
                        value={form.data.priority}
                        onValueChange={(v) => form.setData('priority', v)}
                    >
                        <SelectTrigger id="priority">
                            <SelectValue placeholder="Pick a priority" />
                        </SelectTrigger>
                        <SelectContent>
                            {options.priorities.map((p) => (
                                <SelectItem key={p.value} value={p.value}>
                                    {p.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <InputError message={form.errors.priority} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="category">Category</Label>

                    <Select
                        value={form.data.category}
                        onValueChange={(v) => form.setData('category', v)}
                    >
                        <SelectTrigger id="category">
                            <SelectValue placeholder="Pick a category" />
                        </SelectTrigger>
                        <SelectContent>
                            {options.categories.map((c) => (
                                <SelectItem key={c.value} value={c.value}>
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <InputError message={form.errors.category} />
                </div>
            </div>

            {showStatus && (
                <div className="grid gap-2 sm:max-w-xs">
                    <Label htmlFor="status">Status</Label>

                    <Select
                        value={form.data.status}
                        onValueChange={(v) => form.setData('status', v)}
                    >
                        <SelectTrigger id="status">
                            <SelectValue placeholder="Pick a status" />
                        </SelectTrigger>
                        <SelectContent>
                            {options.statuses.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <InputError message={form.errors.status} />
                </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t pt-4">
                {cancelHref && (
                    <Button asChild variant="ghost" type="button">
                        <a href={cancelHref}>Cancel</a>
                    </Button>
                )}
                <Button type="submit" disabled={form.processing}>
                    {form.processing && (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                    )}
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}
