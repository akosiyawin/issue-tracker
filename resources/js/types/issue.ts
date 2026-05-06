export type IssueOption = {
    value: string;
    label: string;
};

export type IssueOptions = {
    statuses: IssueOption[];
    priorities: IssueOption[];
    categories: IssueOption[];
};

export type IssueFilters = {
    status?: string | null;
    priority?: string | null;
    category?: string | null;
    search?: string | null;
};

export type IssueStats = {
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    escalated: number;
};

export type IssueSubmitter = {
    id: number;
    name: string;
    email: string;
};

export type IssueRecord = {
    id: number;
    user_id: number;
    submitter?: IssueSubmitter;
    title: string;
    description: string;
    priority: IssueOption;
    category: IssueOption;
    status: IssueOption;
    summary: string | null;
    next_action: string | null;
    summary_source: 'llm' | 'rules' | null;
    is_escalated: boolean;
    created_at: string | null;
    updated_at: string | null;
    resolved_at: string | null;
};

export type Paginated<T> = {
    data: T[];
    links: {
        first?: string | null;
        last?: string | null;
        prev?: string | null;
        next?: string | null;
    };
    meta: {
        current_page: number;
        from: number | null;
        to: number | null;
        last_page: number;
        per_page: number;
        total: number;
        path: string;
        links: Array<{
            url: string | null;
            label: string;
            active: boolean;
        }>;
    };
};
