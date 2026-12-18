import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnv, isValidSupabaseConfig } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

const ContactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email address is required').max(200),
  subject: z.string().trim().min(2, 'Subject is required').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
});

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = ContactSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid contact form submission.' },
        { status: 400 }
      );
    }

    const { name, email, subject, message } = parsed.data;
    let persistedTo: 'supabase' | 'validated_receipt' = 'validated_receipt';
    let referenceId = `MSG-${Date.now()}`;

    if (isValidSupabaseConfig()) {
      try {
        const cookieStore = await cookies();
        const { url, key } = getSupabaseEnv();
        const supabase = createServerClient(url, key, {
          cookies: {
            getAll: () => cookieStore.getAll(),
            setAll: () => {},
          },
        });
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('contact_messages')
          .insert({
            user_id: user?.id || null,
            name,
            email,
            subject,
            message,
          })
          .select('id')
          .single();

        if (!error && data?.id) {
          persistedTo = 'supabase';
          referenceId = data.id;
        }
      } catch (dbErr) {
        console.warn('Contact Supabase persistence fallback:', dbErr);
      }
    }

    return NextResponse.json({
      ok: true,
      id: referenceId,
      persistedTo,
      receivedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to submit message.' },
      { status: 500 }
    );
  }
}
