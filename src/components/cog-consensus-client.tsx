'use client';

import { useState, useTransition, useEffect, useRef, useCallback } from 'react';
import { getStepByStepPlan, getSolutionFeedback, getConversationTurn } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BrainCircuit, CheckCircle2, Loader2, Play, Square, Undo2, User, Bot, Sparkles } from 'lucide-react';
import { type GenerateConversationTurnInput } from '@/ai/schemas';

type AppState = 'IDLE' | 'ANALYZING' | 'PLAN_READY' | 'CHATTING' | 'SOLUTION_READY' | 'VALIDATING' | 'COMPLETE' | 'STOPPED';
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

  const conversationRef = useRef(conversation);
  const currentStepRef = useRef(currentStep);
  const planRef = useRef(plan);
  const problemRef = useRef(problem);
  const appStateRef = useRef(appState);
  const stopConversationRef = useRef(false);

  useEffect(() => {
    conversationRef.current = conversation;
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversation]);

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    planRef.current = plan;
  }, [plan]);
  
  useEffect(() => {
    problemRef.current = problem;
  }, [problem]);

  useEffect(() => {
    appStateRef.current = appState;
    if (appState !== 'CHATTING') {
      stopConversationRef.current = true;
    } else {
      stopConversationRef.current = false;
    }
  }, [appState]);

  const handleRunConversation = useCallback(async (stepIndex: number, turnSpeaker: 'Analyst AI' | 'Engineer AI') => {
    if (stopConversationRef.current) {
        return;
    }

    const currentPlan = planRef.current;
    if (!currentPlan || stepIndex >= currentPlan.length) {
      startTransition(() => {
        const solution = conversationRef.current.map(turn => `${turn.sender}: ${turn.rawContent}`).join('\n\n');
        setFinalSolution(solution);
        setAppState('SOLUTION_READY');
      });
      return;
    }
    
    setCurrentStep(stepIndex);

    try {
        const turnInput: Omit<GenerateConversationTurnInput, 'conversationHistory'> & { conversationHistory: string[] } = {
            problemDescription: problemRef.current,
            plan: currentPlan,
            currentStep: currentPlan[stepIndex],
            conversationHistory: conversationRef.current.map(t => `${t.sender}: ${t.rawContent}`),
            currentSpeaker: turnSpeaker,
        };
        const result = await getConversationTurn(turnInput);
        
        const roleInfo = turnSpeaker === ROLES.analyst.name ? ROLES.analyst : ROLES.engineer;
        
        const newTurn: ConversationTurn = {
            sender: turnSpeaker,
            avatar: roleInfo.avatar,
            avatarHint: roleInfo.hint,
            content: result.response,
            rawContent: result.response,
        };
        
        setConversation(prev => [...prev, newTurn]);

        const nextSpeaker = turnSpeaker === ROLES.analyst.name ? ROLES.engineer.name : ROLES.analyst.name;
        const nextStepIndex = turnSpeaker === ROLES.engineer.name ? stepIndex + 1 : stepIndex;
       
        setTimeout(() => handleRunConversation(nextStepIndex, nextSpeaker), 1000);

    } catch(error) {
        toast({ variant: 'destructive', title: 'Conversation Error', description: (error as Error).message });
        setAppState('STOPPED');
    }
  }, [toast]);

  const runConversationFlow = useCallback(() => {
    const lastSpeaker = conversationRef.current.length > 0 ? conversationRef.current[conversationRef.current.length - 1].sender : ROLES.engineer.name;
    const nextSpeaker = lastSpeaker === ROLES.engineer.name ? ROLES.analyst.name : ROLES.engineer.name;
    handleRunConversation(currentStepRef.current, nextSpeaker);
  }, [handleRunConversation]);

  useEffect(() => {
    if (appState === 'CHATTING' && !isPending && !stopConversationRef.current) {
      runConversationFlow();
    }
  // We only want this to run when appState changes to 'CHATTING', or when resuming.
  // Other dependencies are handled via refs and the recursive nature of `handleRunConversation`.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appState, isPending]);

  const handleValidateSolution = () => {
    if (appState === 'SOLUTION_READY' && plan && problem && finalSolution) {
      setAppState('VALIDATING');
      startTransition(async () => {
        try {
          if (!finalSolution) {
            toast({ variant: 'destructive', title: 'Validation Failed', description: "The conversation was empty and could not be validated." });
            setAppState('PLAN_READY');
            return;
          }

          const result = await getSolutionFeedback({ finalSolution, problemDescription: problem, stepByStepPlan: plan });
          setFeedback(result.feedback);
          setAppState('COMPLETE');
        } catch (error) {
          toast({ variant: 'destructive', title: 'Validation Failed', description: (error as Error).message });
          setAppState('PLAN_READY');
        }
      });
    }
  }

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
    setCurrentStep(0);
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

  const handleStartConversation = () => {
    setConversation([]);
    setCurrentStep(0);
    setAppState('CHATTING');
  }

  const handleStopConversation = () => setAppState('STOPPED');
  const handleResumeConversation = () => {
    stopConversationRef.current = false;
    setAppState('CHATTING');
  }
  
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
      <div className="flex flex-col items-center justify-center h-full text-center">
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full h-full">
      {/* Left Column */}
      <div className="lg:col-span-1 flex flex-col h-full">
        <Card className="flex-grow flex flex-col">
          <CardHeader>
            <CardTitle>Problem & Plan</CardTitle>
            <CardDescription>The AI-generated plan to solve the problem.</CardDescription>
          </CardHeader>
          <ScrollArea className="flex-grow">
            <CardContent>
              <p className="font-semibold text-sm mb-2 text-primary">Problem:</p>
              <p className="text-muted-foreground text-sm mb-4">{problem}</p>
              <Separator />
              <p className="font-semibold text-sm my-2 text-primary">Plan:</p>
              <ul className="space-y-3">
                {plan?.map((step, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm">
                    <div>
                      { (appState === 'CHATTING' || appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE') && index < currentStep && <CheckCircle2 className="h-5 w-5 text-green-500" /> }
                      { appState === 'CHATTING' && index === currentStep && <Loader2 className="h-5 w-5 animate-spin text-accent" /> }
                      { (appState === 'PLAN_READY' || appState === 'STOPPED' || (appState !== 'ANALYZING' && index > currentStep) || (appState==='COMPLETE' && index >= currentStep) || appState === 'SOLUTION_READY') && (
                        <div className={`h-5 w-5 rounded-full flex items-center justify-center bg-muted flex-shrink-0`}>
                          <span className="text-xs font-bold text-muted-foreground">{index + 1}</span>
                        </div>
                      )}
                    </div>
                    <span className={`flex-1 ${(appState === 'COMPLETE' || (appState !== 'IDLE' && appState !== 'ANALYZING' && index < currentStep)) ? 'line-through text-muted-foreground' : ''}`}>{step}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </ScrollArea>
           <div className="flex-shrink-0 p-6 pt-0">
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
            {appState === 'SOLUTION_READY' && (
              <Button onClick={handleValidateSolution} className="w-full" size="lg" disabled={isPending}>
                {isPending ? <><Loader2 className="animate-spin" /> Validating...</> : <><CheckCircle2 /> Validate Solution</>}
              </Button>
            )}
            {(appState === 'COMPLETE') && (
              <Button onClick={handleReset} className="w-full">
                <Undo2 /> Start Over
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-2 flex flex-col h-full min-h-0">
        <Card className="flex-grow flex flex-col overflow-hidden">
          <CardHeader>
            <CardTitle>{appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE' ? 'Final Solution' : 'Collaborative Chat'}</CardTitle>
            <CardDescription>
              {appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE' 
                ? 'This is the complete solution generated by the AI agents.'
                : 'Witness the AI models working together in real-time.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow overflow-hidden">
             <ScrollArea className="h-full w-full pr-4">
               <div ref={chatContainerRef} className="space-y-6">
                {appState !== 'SOLUTION_READY' && appState !== 'VALIDATING' && appState !== 'COMPLETE' && conversation.map((turn, index) => (
                  <div key={index} className={`flex items-start gap-3 ${turn.sender === ROLES.engineer.name ? 'flex-row-reverse' : ''}`}>
                    <Avatar>
                      <AvatarImage src={turn.avatar} alt={turn.sender} data-ai-hint={turn.avatarHint} />
                      <AvatarFallback>{turn.sender === ROLES.analyst.name ? <Bot /> : <User/>}</AvatarFallback>
                    </Avatar>
                    <div className={`rounded-lg p-3 max-w-lg ${turn.sender === ROLES.analyst.name ? 'bg-muted' : 'bg-primary text-primary-foreground'}`}>
                      <p className="font-bold text-sm mb-1">{turn.sender}</p>
                      <p className="text-sm whitespace-pre-wrap">{turn.content}</p>
                    </div>
                  </div>
                ))}
                 {(appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE') && finalSolution && (
                    <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                      {finalSolution}
                    </div>
                  )}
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
          <Card className="flex-shrink-0 mt-6 max-h-60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="text-accent" />Solution Validation & Feedback</CardTitle>
              <CardDescription>A third AI model has reviewed the final solution.</CardDescription>
            </CardHeader>
            <ScrollArea>
              <CardContent className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                  <p>{feedback}</p>
              </CardContent>
            </ScrollArea>
          </Card>
        )}
      </div>
    </div>
  );
}

    