import { Head } from '@inertiajs/react';
import { IssueForm } from '@/components/issues/issue-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import issues from '@/routes/issues';
import type { IssueOptions } from '@/types/issue';

type Props = {
    options: IssueOptions;
};

export default function IssueCreate({ options }: Props) {
    return (
        <>
            <Head title="New issue" />

            <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
                <div className="space-y-2">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Submit a new issue
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Once submitted, a one-line summary and a suggested next
                        action will be generated automatically.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Issue details
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <IssueForm
                            options={options}
                            submitUrl={issues.store().url}
                            method="post"
                            submitLabel="Submit issue"
                            cancelHref={issues.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

IssueCreate.layout = {
    breadcrumbs: [
        { title: 'Issues', href: issues.index().url },
        { title: 'New' },
    ],
};
