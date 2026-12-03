import { auth } from '@/lib/auth/server';
export default auth.middleware({
  loginUrl: '/',
  publicRoutes: ['/', '/api/game', '/api/health', '/policy.mjs', '/trainer.worker.js', '/goal-policy.mjs', '/briefing-trainer.worker.js', '/manifest.webmanifest', '/favicon.svg'],
});
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|\\.well-known/workflow/).*)'] };
