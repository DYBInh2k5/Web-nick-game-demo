import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim();
    const subject = String(body.subject ?? 'General Inquiry').trim();
    const message = String(body.message ?? '').trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Please fill in your name, email, and message.' },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.create({
      data: { name, email, subject, message },
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    console.error('Support ticket error:', error);
    return NextResponse.json({ error: 'Failed to submit message.' }, { status: 500 });
  }
}
