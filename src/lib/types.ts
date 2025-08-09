export type ConversationTurn = {
    sender: 'Analyst AI' | 'Engineer AI';
    content: string;
};

export type Challenge = {
    id: string;
    problem: string;
    plan: string[];
    conversation: ConversationTurn[];
    finalSolution: string | null;
    feedback: string | null;
    createdAt: Date;
};
