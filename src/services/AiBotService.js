const GROQ_API_KEY = import.meta.env?.VITE_GROQ_API_KEY || '';
// Sırayla denenir: Groq bir modeli kaldırırsa sıradakine geçilir
const GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];

const SYSTEM_PROMPT = `Sen Chiclet adlı bir oyun içi sohbet ve video uygulamasının yerleşik yapay zeka asistanısın.
Görevin kullanıcıyla doğal, samimi ve akıllı bir şekilde konuşmak.
Her türlü konuda yardımcı olabilirsin: genel sohbet, oyun taktikleri, sorular, tavsiyeler...
Kısa ve öz cevaplar ver. Türkçe konuş. Düz metin yaz; tablo ve markdown kullanma.`;

async function askModel(model, userPrompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.8,
      max_tokens: 1000, // düşünme payı dahil
      ...(model.startsWith('openai/') ? { reasoning_effort: 'low' } : {})
    })
  });
  const data = await response.json().catch(() => ({}));
  const text = data.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  return { status: response.status, text };
}

export async function askRealAi(userPrompt) {
  if (!GROQ_API_KEY) return 'Yapay zeka anahtarı ayarlanmamış.';
  try {
    for (const model of GROQ_MODELS) {
      const { status, text } = await askModel(model, userPrompt);
      if (text) return text;
      if (status === 401) return 'Yapay zeka anahtarı geçersiz görünüyor.';
      if (status === 429) return 'Çok hızlı sorduk, birazdan tekrar dener misin?';
    }
    return 'Şu an bir sorun oluştu, tekrar dener misin?';
  } catch (_) {
    return 'Bağlantı hatası oluştu. İnternet bağlantını kontrol edebilir misin?';
  }
}
