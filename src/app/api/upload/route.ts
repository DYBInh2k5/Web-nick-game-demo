import { NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: 'No image files provided.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'account-images';
    const urls: string[] = [];

    for (const file of files.slice(0, 4)) {
      if (!file.type.startsWith('image/')) continue;
      const ext = file.name.split('.').pop() || 'png';
      const fileName = `${user.id}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (supabase) {
        const { error } = await supabase.storage.from(bucket).upload(fileName, buffer, {
          contentType: file.type,
          upsert: false,
        });
        if (error) {
          console.error('Supabase upload error:', error);
          throw new Error('Failed to upload image to Supabase Storage');
        }
        const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
        urls.push(data.publicUrl);
      } else {
        // Local fallback under public/uploads so it works out-of-the-box without Supabase keys
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', user.id);
        await fs.mkdir(uploadDir, { recursive: true });
        const localName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
        await fs.writeFile(path.join(uploadDir, localName), buffer);
        urls.push(`/uploads/${user.id}/${localName}`);
      }
    }

    return NextResponse.json({
      urls,
      storage: supabase ? 'supabase' : 'local',
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Image upload failed.' }, { status: 500 });
  }
}
