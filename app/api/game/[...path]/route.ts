import {interpretBriefing} from '@/game/briefing-provider';
import { after } from 'next/server';
import { auth } from '@/lib/auth/server';
import { getStore } from '@/db';
import { gameApi } from '@/game/api';
import {generateWorldAI,worldAiAvailability} from '@/game/world-ai-provider';
import {startSimulation} from '@/workflows/start-simulation';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';
async function handle(request: Request) {
  try {
    const { data: session } = await auth.getSession();
    return gameApi(request, {
      DB: getStore(),
      generateWorldAI,worldAiAvailability,interpretBriefing,startExperiment:startSimulation,
      user: session?.user ?? null,
      FIRST_SPARK_ADMIN_EMAILS: process.env.FIRST_SPARK_ADMIN_EMAILS,
    }, { waitUntil: promise => after(() => promise) });
  } catch {
    console.error('Game request initialization failed.');
    return Response.json({ error: 'The server is temporarily unavailable. Please try again.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
export { handle as GET, handle as POST };
