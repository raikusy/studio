'use client';

import { useState, useTransition, useEffect, useRef } from 'react';
import { getStepByStepPlan, getSolutionFeedback } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BrainCircuit, CheckCircle2, Loader2, Play, Square, ThumbsUp, Undo2, User, Bot, Sparkles } from 'lucide-react';

type AppState = 'IDLE' | 'ANALYZING' | 'PLAN_READY' | 'CHATTING' | 'VALIDATING' | 'COMPLETE' | 'STOPPED';
type ConversationTurn = {
  sender: 'Analyst AI' | 'Engineer AI';
  avatar: string;
  avatarHint: string;
  content: React.ReactNode;
  rawContent: string;
};

const ROLES = {
  analyst: { name: 'Analyst AI', avatar: 'https://placehold.co/40x40/4B0082/FFFFFF.png', hint: 'brainstorming ideas' },
  engineer: { name: 'Engineer AI', avatar: 'https://placehold.co/40x40/008080/FFFFFF.png', hint: 'building project' },
};

export function CogConsensusClient() {
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [problem, setProblem] = useState('');
  const [plan, setPlan] = useState<string[] | null>(null);
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [finalSolution, setFinalSolution] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const conversationStateRef = useRef(conversation);

  useEffect(() => {
    conversationStateRef.current = conversation;
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversation]);

  useEffect(() => {
    let conversationTimeout: NodeJS.Timeout;
    if (appState === 'CHATTING' && plan) {
      const runConversation = (stepIndex: number) => {
        if (stepIndex >= plan.length) {
          const solution = conversationStateRef.current.map(turn => turn.rawContent).join('\n\n');
          setFinalSolution(solution);
          setAppState('VALIDATING');
          return;
        }
        setCurrentStep(stepIndex);
        conversationTimeout = setTimeout(() => {
          const analystContent = `For step "${plan[stepIndex]}", my analysis suggests we should define the primary components and data flow before implementation. We need to ensure scalability and maintainability.`;
          const analystMessage: ConversationTurn = {
            sender: ROLES.analyst.name,
            avatar: ROLES.analyst.avatar,
            avatarHint: ROLES.analyst.hint,
            content: <>For step <strong>{`"${plan[stepIndex]}"`}</strong>, my analysis suggests we should define the primary components and data flow before implementation. We need to ensure scalability and maintainability.</>,
            rawContent: analystContent,
          };
          setConversation(prev => [...prev, analystMessage]);
          conversationTimeout = setTimeout(() => {
            const engineerContent = `Acknowledged. I will now proceed with the implementation for "${plan[stepIndex]}", focusing on creating a modular and efficient structure as you suggested.`;
            const engineerMessage: ConversationTurn = {
              sender: ROLES.engineer.name,
              avatar: ROLES.engineer.avatar,
              avatarHint: ROLES.engineer.hint,
              content: <>Acknowledged. I will now proceed with the implementation for <strong>{`"${plan[stepIndex]}"`}</strong>, focusing on creating a modular and efficient structure as you suggested.</>,
              rawContent: engineerContent,
            };
            setConversation(prev => [...prev, engineerMessage]);
            if (appState === 'CHATTING') runConversation(stepIndex + 1);
          }, 2000);
        }, 2000);
      };
      runConversation(0);
    }
    return () => clearTimeout(conversationTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appState, plan]);

  useEffect(() => {
    if (appState === 'VALIDATING' && finalSolution && plan && problem) {
      startTransition(async () => {
        try {
          const result = await getSolutionFeedback({ finalSolution, problemDescription: problem, stepByStepPlan: plan });
          setFeedback(result.feedback);
          setAppState('COMPLETE');
        } catch (error) {
          toast({ variant: 'destructive', title: 'Validation Failed', description: (error as Error).message });
          setAppState('PLAN_READY');
        }
      });
    }
  }, [appState, finalSolution, plan, problem, toast]);

  const handleProblemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Problem description cannot be empty.' });
      return;
    }
    setAppState('ANALYZING');
    setPlan(null);
    setConversation([]);
    setFinalSolution(null);
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await getStepByStepPlan({ problemDescription: problem });
        setPlan(result.plan);
        setAppState('PLAN_READY');
      } catch (error) {
        toast({ variant: 'destructive', title: 'Analysis Failed', description: (error as Error).message });
        setAppState('IDLE');
      }
    });
  };

  const handleStartConversation = () => setAppState('CHATTING');
  const handleStopConversation = () => setAppState('STOPPED');
  const handleResumeConversation = () => setAppState('CHATTING');
  const handleReset = () => {
    setAppState('IDLE');
    setProblem('');
    setPlan(null);
    setConversation([]);
    setFinalSolution(null);
    setFeedback(null);
    setCurrentStep(0);
  };
  
  if (appState === 'IDLE' || appState === 'ANALYZING') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Card className="w-full max-w-2xl shadow-lg">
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
                disabled={appState === 'ANALYZING'}
              />
              <Button type="submit" className="w-full" size="lg" disabled={appState === 'ANALYZING'}>
                {appState === 'ANALYZING' ? <Loader2 className="animate-spin" /> : <BrainCircuit />}
                {appState === 'ANALYZING' ? 'Analyzing...' : 'Generate Plan'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <aside className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Problem & Plan</CardTitle>
            <CardDescription>The AI-generated plan to solve the problem.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-semibold text-sm mb-2 text-primary">Problem:</p>
            <p className="text-muted-foreground text-sm mb-4">{problem}</p>
            <Separator />
            <p className="font-semibold text-sm my-2 text-primary">Plan:</p>
            <ul className="space-y-3">
              {plan?.map((step, index) => (
                <li key={index} className="flex items-start gap-3 text-sm">
                  <div>
                    {appState === 'CHATTING' && index < currentStep && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    {appState === 'CHATTING' && index === currentStep && <Loader2 className="h-5 w-5 animate-spin text-accent" />}
                    {(appState !== 'CHATTING' || index > currentStep) && (
                      <div className={`h-5 w-5 rounded-full flex items-center justify-center bg-muted`}>
                         <span className="text-xs font-bold text-muted-foreground">{index + 1}</span>
                      </div>
                    )}
                  </div>
                  <span className={`flex-1 ${index < currentStep ? 'line-through text-muted-foreground' : ''}`}>{step}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        {appState === 'PLAN_READY' && (
          <Button onClick={handleStartConversation} className="w-full" size="lg">
            <Play /> Start Conversation
          </Button>
        )}
         {(appState === 'CHATTING' || appState === 'STOPPED') && (
           <Button onClick={appState === 'CHATTING' ? handleStopConversation : handleResumeConversation} className="w-full" variant="outline">
             {appState === 'CHATTING' ? <><Square/> Stop</> : <><Play/> Resume</>}
           </Button>
         )}
        {(appState === 'COMPLETE') && (
          <Button onClick={handleReset} className="w-full">
            <Undo2 /> Start Over
          </Button>
        )}
      </aside>

      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Collaborative Chat</CardTitle>
            <CardDescription>Witness the AI models working together in real-time.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] w-full pr-4">
               <div ref={chatContainerRef} className="space-y-6">
                {conversation.map((turn, index) => (
                  <div key={index} className={`flex items-start gap-3 ${turn.sender === ROLES.engineer.name ? 'justify-end' : ''}`}>
                    {turn.sender === ROLES.analyst.name && (
                      <Avatar>
                        <AvatarImage src={turn.avatar} alt={turn.sender} data-ai-hint={turn.avatarHint} />
                        <AvatarFallback><Bot /></AvatarFallback>
                      </Avatar>
                    )}
                    <div className={`rounded-lg p-3 max-w-lg ${turn.sender === ROLES.analyst.name ? 'bg-muted' : 'bg-primary text-primary-foreground'}`}>
                      <p className="font-bold text-sm mb-1">{turn.sender}</p>
                      <p className="text-sm">{turn.content}</p>
                    </div>
                    {turn.sender === ROLES.engineer.name && (
                      <Avatar>
                        <AvatarImage src={turn.avatar} alt={turn.sender} data-ai-hint={turn.avatarHint} />
                        <AvatarFallback><User /></AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                 {appState === 'VALIDATING' && (
                  <div className="flex items-center justify-center p-4 space-x-2 text-muted-foreground">
                    <Loader2 className="animate-spin h-5 w-5"/>
                    <span>Validating final solution...</span>
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        
        {appState === 'COMPLETE' && feedback && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="text-accent" />Solution Validation & Feedback</CardTitle>
              <CardDescription>A third AI model has reviewed the final solution.</CardDescription>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                <p>{feedback}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
