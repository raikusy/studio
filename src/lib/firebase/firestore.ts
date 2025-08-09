import { db } from './firebase';
import { collection, addDoc, doc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import type { ConversationTurn } from '../types';

export async function createChallenge(data: { problem: string; plan: string[] }): Promise<string> {
  const docRef = await addDoc(collection(db, "challenges"), {
    ...data,
    createdAt: serverTimestamp(),
    conversation: [],
    finalSolution: null,
    feedback: null,
  });
  return docRef.id;
}

export async function addConversationTurn(challengeId: string, turn: ConversationTurn): Promise<void> {
    const challengeRef = doc(db, "challenges", challengeId);
    await updateDoc(challengeRef, {
        conversation: arrayUnion(turn)
    });
}

export async function updateChallenge(challengeId: string, data: { finalSolution?: string; feedback?: string }): Promise<void> {
    const challengeRef = doc(db, "challenges", challengeId);
    await updateDoc(challengeRef, data);
}
