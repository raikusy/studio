import Link from 'next/link';
import { Header } from '@/components/header';
import { db } from '@/lib/firebase/firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Challenge } from '@/lib/types';


async function getChallenges() {
  const challengesCol = query(collection(db, 'challenges'), orderBy('createdAt', 'desc'));
  const challengeSnapshot = await getDocs(challengesCol);
  const challengeList = challengeSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt.toDate(),
  } as Challenge));
  return challengeList;
}

export default async function Home() {
  const challenges = await getChallenges();

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Challenges</h1>
          <Button asChild>
            <Link href="/challenge">
              <PlusCircle />
              New Challenge
            </Link>
          </Button>
        </div>
        
        {challenges.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="text-xl font-semibold">No Challenges Yet</h2>
            <p className="text-muted-foreground mt-2">Get started by creating a new challenge.</p>
            <Button asChild className="mt-4">
              <Link href="/challenge">
                <PlusCircle />
                New Challenge
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {challenges.map(challenge => (
              <Link href={`/challenge/${challenge.id}`} key={challenge.id} className="block hover:shadow-lg transition-shadow rounded-lg">
                <Card className="h-full flex flex-col">
                  <CardHeader>
                    <CardTitle className="line-clamp-2">{challenge.problem}</CardTitle>
                    <CardDescription>{formatDistanceToNow(new Date(challenge.createdAt), { addSuffix: true })}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {challenge.plan?.join(' ')}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
