import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
export const app = () => getApps()[0] ?? initializeApp({ apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID });
export async function signIn() { const a = getAuth(app()); if (!a.currentUser) await signInWithPopup(a, new GoogleAuthProvider()); return a.currentUser; }
export async function liveOrder(body: any) {
  const a = getAuth(app()); if (!a.currentUser) await signInWithPopup(a, new GoogleAuthProvider());
  const r = await fetch(process.env.NEXT_PUBLIC_ORDER_URL!, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await a.currentUser!.getIdToken()) }, body: JSON.stringify({ ...body, confirm: 'LIVE' }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
}
