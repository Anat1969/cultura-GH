// CultureArch: narration for the cover film. One Hebrew sentence in, Gemini TTS
// out (voice Aoede, the house narrator of Anat's films), as base64 PCM with its
// mime type: the same answer shape as musicprompt-tts, so the shared
// tts-gemini.py of anat-demo-video reads it unchanged. Free Gemini key only.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const key = Deno.env.get('GEMINI_API_KEY')?.trim();
    if (!key) return json({ error: 'no GEMINI_API_KEY' }, 500);
    const { text, voice, style } = await req.json();
    // A narration line, not a book: keeps the free quota for its purpose.
    if (!text || typeof text !== 'string' || text.length > 400) return json({ error: 'text: 1-400 characters' }, 400);
    const prompt = `${typeof style === 'string' ? style.slice(0, 400) : ''}\n${text}`.trim();
    let last = '';
    for (const model of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: typeof voice === 'string' ? voice : 'Aoede' } } },
          },
        }),
      });
      const j = await r.json();
      const part = j?.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData);
      if (part?.inlineData?.data) return json({ audio: part.inlineData.data, mime: part.inlineData.mimeType, model });
      last = `${model}: ${r.status} ${JSON.stringify(j?.error?.message || j).slice(0, 200)}`;
    }
    return json({ error: last }, 502);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
