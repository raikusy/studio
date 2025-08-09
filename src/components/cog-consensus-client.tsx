'use client';

import { useState, useTransition, useEffect, useRef, useCallback } from 'react';
import { getSolutionFeedback, getConversationTurn } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BrainCircuit, CheckCircle2, Loader2, Play, Square, Undo2, User, Bot, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { type Challenge, type ConversationTurn } from '@/lib/types';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/firebase';
import { useRouter } from 'next/navigation';


type AppState = 'IDLE' | 'PLAN_READY' | 'CHATTING' | 'SOLUTION_READY' | 'VALIDATING' | 'COMPLETE' | 'STOPPED';

const ROLES = {
  analyst: { name: 'Analyst AI', avatar: 'https://placehold.co/40x40/4B0082/FFFFFF.png', hint: 'brainstorming ideas' },
  engineer: { name: 'Engineer AI', avatar: 'https://placehold.co/40x40/008080/FFFFFF.png', hint: 'building project' },
};

export function CogConsensusClient({ initialChallenge }: { initialChallenge: Challenge }) {
  const [challenge, setChallenge] = useState<Challenge>(initialChallenge);
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const stopConversationRef = useRef(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "challenges", initialChallenge.id), (doc) => {
        const data = doc.data();
        if (data) {
            const updatedChallenge = {
                id: doc.id,
                ...data,
                createdAt: data.createdAt.toDate(),
            } as Challenge;
            setChallenge(updatedChallenge);
        }
    });
    return () => unsub();
  }, [initialChallenge.id]);
  
  useEffect(() => {
    if (challenge.feedback) {
        setAppState('COMPLETE');
    } else if (challenge.finalSolution) {
        setAppState('SOLUTION_READY');
    } else if (challenge.conversation && challenge.conversation.length > 0) {
        // This is tricky. We need to determine if we are stopped or chatting.
        // For now, let's assume if there's a conversation, we can resume.
        setAppState('STOPPED');
    } else if (challenge.plan) {
        setAppState('PLAN_READY');
    } else {
        setAppState('IDLE');
    }

    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [challenge]);

  const handleRunConversation = useCallback(async (stepIndex: number, turnSpeaker: 'Analyst AI' | 'Engineer AI') => {
    if (stopConversationRef.current || appStateRef.current !== 'CHATTING') {
        return;
    }

    if (!challenge.plan || stepIndex >= challenge.plan.length) {
      startTransition(() => {
        const solution = challenge.conversation.map(turn => `${turn.sender}: ${turn.content}`).join('\n\n');
        // This will be saved to DB by the validation flow.
        setChallenge(c => ({...c, finalSolution: solution}));
        setAppState('SOLUTION_READY');
      });
      return;
    }
    
    setCurrentStep(stepIndex);

    try {
        const turnInput = {
            challengeId: challenge.id,
            problemDescription: challenge.problem,
            plan: challenge.plan,
            currentStep: challenge.plan[stepIndex],
            conversationHistory: challenge.conversation.map(t => `${t.sender}: ${t.content}`),
            currentSpeaker: turnSpeaker,
        };
        // The result will be written to firestore which will trigger a state update
        await getConversationTurn(turnInput);
        
        const nextSpeaker = turnSpeaker === ROLES.analyst.name ? ROLES.engineer.name : ROLES.analyst.name;
        const nextStepIndex = turnSpeaker === ROLES.engineer.name ? stepIndex + 1 : stepIndex;
       
        setTimeout(() => handleRunConversation(nextStepIndex, nextSpeaker), 1000);

    } catch(error) {
        toast({ variant: 'destructive', title: 'Conversation Error', description: (error as Error).message });
        setAppState('STOPPED');
    }
  }, [challenge, toast]);

  const appStateRef = useRef(appState);
   useEffect(() => {
    appStateRef.current = appState;
    if (appState !== 'CHATTING') {
      stopConversationRef.current = true;
    } else {
      stopConversationRef.current = false;
    }
  }, [appState]);

  useEffect(() => {
    if (appState === 'CHATTING' && !stopConversationRef.current) {
        const lastTurn = challenge.conversation[challenge.conversation.length - 1];
        const lastSpeaker = lastTurn ? lastTurn.sender : ROLES.engineer.name;
        const nextSpeaker = lastSpeaker === ROLES.engineer.name ? ROLES.analyst.name : ROLES.engineer.name;
        
        let initialStep = 0;
        if(lastSpeaker === ROLES.engineer.name) {
            // If engineer just spoke, we move to the next step.
            const lastStepDiscussed = challenge.plan.indexOf(challenge.conversation[challenge.conversation.length - 2]?.content);
            initialStep = currentStep + 1;
        } else {
            initialStep = currentStep;
        }
        
        handleRunConversation(initialStep, nextSpeaker);
    }
  }, [appState, challenge.conversation, challenge.plan, currentStep, handleRunConversation]);

  const handleValidateSolution = () => {
    if (appState === 'SOLUTION_READY' && challenge.plan && challenge.problem && challenge.finalSolution) {
      setAppState('VALIDATING');
      startTransition(async () => {
        try {
          if (!challenge.finalSolution) {
            toast({ variant: 'destructive', title: 'Validation Failed', description: "The conversation was empty and could not be validated." });
            setAppState('PLAN_READY');
            return;
          }

          await getSolutionFeedback({ 
              challengeId: challenge.id,
              finalSolution: challenge.finalSolution,
              problemDescription: challenge.problem,
              stepByStepPlan: challenge.plan
          });
          // State will update via Firestore listener
        } catch (error) {
          toast({ variant: 'destructive', title: 'Validation Failed', description: (error as Error).message });
          setAppState('SOLUTION_READY');
        }
      });
    }
  }

  const handleStartConversation = () => {
    setCurrentStep(0);
    setAppState('CHATTING');
  }

  const handleStopConversation = () => setAppState('STOPPED');
  const handleResumeConversation = () => {
    stopConversationRef.current = false;
    setAppState('CHATTING');
  }
  
  const handleReset = () => {
    router.push('/challenge');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full flex-grow min-h-0">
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
              <p className="text-muted-foreground text-sm mb-4">{challenge.problem}</p>
              <Separator />
              <p className="font-semibold text-sm my-2 text-primary">Plan:</p>
              <ul className="space-y-3">
                {challenge.plan?.map((step, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm">
                    <div>
                      { (appState === 'CHATTING' || appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE') && index < currentStep && <CheckCircle2 className="h-5 w-5 text-green-500" /> }
                      { appState === 'CHATTING' && index === currentStep && <Loader2 className="h-5 w-5 animate-spin text-accent" /> }
                      { (appState === 'PLAN_READY' || appState === 'STOPPED' || (appState !== 'IDLE' && index > currentStep) || (appState==='COMPLETE' && index >= currentStep) || appState === 'SOLUTION_READY' || appState === 'VALIDATING') && (
                        <div className={`h-5 w-5 rounded-full flex items-center justify-center bg-muted flex-shrink-0`}>
                          <span className="text-xs font-bold text-muted-foreground">{index + 1}</span>
                        </div>
                      )}
                    </div>
                    <span className={`flex-1 ${(appState === 'COMPLETE' || (appState !== 'IDLE' && index < currentStep)) ? 'line-through text-muted-foreground' : ''}`}>{step}</span>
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
                <Undo2 /> Start New Challenge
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
                {appState !== 'SOLUTION_READY' && appState !== 'VALIDATING' && appState !== 'COMPLETE' && challenge.conversation.map((turn, index) => (
                  <div key={index} className={`flex items-start gap-3 ${turn.sender === ROLES.engineer.name ? 'flex-row-reverse' : ''}`}>
                    <Avatar>
                      <AvatarImage src={turn.sender === ROLES.analyst.name ? ROLES.analyst.avatar : ROLES.engineer.avatar} alt={turn.sender} data-ai-hint={turn.sender === ROLES.analyst.name ? ROLES.analyst.hint : ROLES.engineer.hint} />
                      <AvatarFallback>{turn.sender === ROLES.analyst.name ? <Bot /> : <User/>}</AvatarFallback>
                    </Avatar>
                    <div className={`rounded-lg p-3 max-w-lg ${turn.sender === ROLES.analyst.name ? 'bg-muted' : 'bg-primary text-primary-foreground'}`}>
                      <p className="font-bold text-sm mb-1">{turn.sender}</p>
                      <div className="text-sm prose prose-sm dark:prose-invert max-w-none prose-p:my-0"><ReactMarkdown>{turn.content}</ReactMarkdown></div>
                    </div>
                  </div>
                ))}
                 {(appState === 'SOLUTION_READY' || appState === 'VALIDATING' || appState === 'COMPLETE') && challenge.finalSolution && (
                    <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                      {challenge.finalSolution}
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
        
        {appState === 'COMPLETE' && challenge.feedback && (
          <Card className="flex-shrink-0 mt-6 max-h-60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="text-accent" />Solution Validation & Feedback</CardTitle>
              <CardDescription>A third AI model has reviewed the final solution.</CardDescription>
            </CardHeader>
            <ScrollArea>
              <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                  <ReactMarkdown>{challenge.feedback}</ReactMarkdown>
              </CardContent>
            </ScrollArea>
          </Card>
        )}
      </div>
    </div>
  );
}
