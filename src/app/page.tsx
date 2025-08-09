import { Header } from '@/components/header';
import { CogConsensusClient } from '@/components/cog-consensus-client';

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 overflow-y-hidden">
        <CogConsensusClient />
      </main>
    </div>
  );
}
