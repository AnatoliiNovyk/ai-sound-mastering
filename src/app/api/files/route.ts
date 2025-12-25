import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileName = searchParams.get('name');

  if (!fileName) {
    return NextResponse.json({ error: 'File name is required' }, { status: 400 });
  }

  // Захист від Path Traversal
  const safeName = path.basename(fileName);
  const tempDir = os.tmpdir();
  const filePath = path.join(tempDir, 'aura_uploads', safeName);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  try {
    const fileBuffer = fs.readFileSync(filePath);
    
    // Визначаємо MIME-тип (спрощено)
    let contentType = 'application/octet-stream';
    if (safeName.endsWith('.mp3')) contentType = 'audio/mpeg';
    if (safeName.endsWith('.wav')) contentType = 'audio/wav';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('File read error:', error);
    return NextResponse.json({ error: 'Error reading file' }, { status: 500 });
  }
}
