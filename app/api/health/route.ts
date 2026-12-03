import { getStore } from '@/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;
export async function GET() {
  try {
    // Verify the migration and pooled runtime connection without exposing rows.
    await getStore().prepare('SELECT id FROM profiles LIMIT 1').first();
    return Response.json({ status: 'ready', workflowDeployment: Boolean(process.env.VERCEL_DEPLOYMENT_ID) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Readiness database check failed.');
    return Response.json({ status: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
