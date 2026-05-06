import { Head } from '@inertiajs/react';
import { IssueForm } from '@/components/issues/issue-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import issues from '@/routes/issues';
import type { IssueOptions, IssueRecord } from '@/types/issue';

type Props = {
    issue: IssueRecord;
    options: IssueOptions;
};

export default function IssueEdit({ issue, options }: Props) {
    return (
        <>
            <Head title={`Edit · ${issue.title}`} />

            <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
                <div className="space-y-2">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Edit issue
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Updating title, description, category, or priority will
                        regenerate the AI summary and suggested next action.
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
                            issue={issue}
                            submitUrl={issues.update(issue.id).url}
                            method="patch"
                            submitLabel="Save changes"
                            showStatus
                            cancelHref={issues.show(issue.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

IssueEdit.layout = {
    breadcrumbs: [
        { title: 'Issues', href: issues.index().url },
        { title: 'Edit' },
    ],
};
