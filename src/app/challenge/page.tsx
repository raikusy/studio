'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { getStepByStepPlan } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Loader2 } from 'lucide-react';
import { Header } from '@/components/header';

export default function NewChallengePage() {
  const [problem, setProblem] = useState('');
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleProblemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Problem description cannot be empty.' });
      return;
    }

    startTransition(async () => {
      try {
        const result = await getStepByStepPlan({ problemDescription: problem });
        toast({ title: 'Success', description: 'New challenge created and plan generated.' });
        router.push(`/challenge/${result.challengeId}`);
      } catch (error) {
        toast({ variant: 'destructive', title: 'Analysis Failed', description: (error as Error).message });
      }
    });
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow flex items-center justify-center">
        <div className="w-full max-w-2xl mx-auto px-4">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-bold tracking-tight">Describe Your Challenge</CardTitle>
              <CardDescription>Enter a problem, and our AI duo will collaboratively devise a solution.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProblemSubmit} className="space-y-4">
                <Textarea
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  placeholder="For example: 'Design a scalable architecture for a real-time chat application...'"
                  className="min-h-[150px] text-base"
                  disabled={isPending}
                />
                <Button type="submit" className="w-full" size="lg" disabled={isPending}>
                  {isPending ? <Loader2 className="animate-spin" /> : <BrainCircuit />}
                  {isPending ? 'Analyzing...' : 'Generate Plan'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
