import { Header } from '@/components/header';
import { CogConsensusClient } from '@/components/cog-consensus-client';
import { type Challenge } from '@/lib/types';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { notFound } from 'next/navigation';
import { getChallengeById } from '@/lib/repositories/challenges';

async function getChallenge(id: string): Promise<Challenge | null> {
  return getChallengeById(id);
}


export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const chellangeId = (await params).id
  const challenge = await getChallenge(chellangeId);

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
