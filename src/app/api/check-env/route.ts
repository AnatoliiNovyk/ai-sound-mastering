import { NextResponse } from 'next/server';

export async function GET() {
  const hasClientId = !!process.env.GOOGLE_CLIENT_ID;
  const hasClientSecret = !!process.env.GOOGLE_CLIENT_SECRET;
  const hasNextAuthSecret = !!process.env.NEXTAUTH_SECRET;
  const hasNextAuthUrl = !!process.env.NEXTAUTH_URL;

  return NextResponse.json({
    GOOGLE_CLIENT_ID: hasClientId ? 'Loaded' : 'MISSING',
    GOOGLE_CLIENT_SECRET: hasClientSecret ? 'Loaded' : 'MISSING',
    NEXTAUTH_SECRET: hasNextAuthSecret ? 'Loaded' : 'MISSING',
    NEXTAUTH_URL: hasNextAuthUrl ? 'Loaded' : 'MISSING',
    envFileLoaded: process.env.NODE_ENV
  });
}
