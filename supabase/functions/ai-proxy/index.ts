import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const { systemPrompt, userPayload, maxTokens = 700 } = await req.json() as {
      systemPrompt: string;
      userPayload: object;
      maxTokens?: number;
    };

    if (!systemPrompt || !userPayload) {
      return new Response(
        JSON.stringify({ error: 'Missing systemPrompt or userPayload' }),
        { status: 400, headers: { ...CORS, 'Content-Type': 'application/json' } },
      );
    }

    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'OPENAI_API_KEY secret is not set in Supabase Edge Function secrets' }),
        { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } },
      );
    }

    const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: maxTokens,
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(userPayload) },
        ],
      }),
    });

    if (!openAiRes.ok) {
      const errBody = await openAiRes.text().catch(() => '');
      return new Response(
        JSON.stringify({ error: `OpenAI error ${openAiRes.status}: ${errBody.slice(0, 200)}` }),
        { status: openAiRes.status, headers: { ...CORS, 'Content-Type': 'application/json' } },
      );
    }

    const data = await openAiRes.json() as {
      choices: Array<{ message: { content: string }; finish_reason: string }>;
    };

    const content = data.choices?.[0]?.message?.content ?? '';
    const finishReason = data.choices?.[0]?.finish_reason ?? 'stop';

    return new Response(
      JSON.stringify({ content, finishReason }),
      { headers: { ...CORS, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } },
    );
  }
});
