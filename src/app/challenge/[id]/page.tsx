import { Header } from '@/components/header';
import { CogConsensusClient } from '@/components/cog-consensus-client';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/firebase';
import { Challenge } from '@/lib/types';
import { notFound } from 'next/navigation';

async function getChallenge(id: string): Promise<Challenge | null> {
    const docRef = doc(db, "challenges", id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
        return null;
    }

    const data = docSnap.data();
    return {
        id: docSnap.id,
        problem: data.problem,
        plan: data.plan,
        conversation: data.conversation || [],
        finalSolution: data.finalSolution || null,
        feedback: data.feedback || null,
        createdAt: data.createdAt.toDate(),
    };
}


export default async function ChallengePage({ params }: { params: { id: string } }) {
  const challenge = await getChallenge(params.id);

  if (!challenge) {
    notFound();
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 flex flex-col">
        <CogConsensusClient initialChallenge={challenge} />
      </main>
    </div>
  );
}
