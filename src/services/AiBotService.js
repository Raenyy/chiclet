// Anahtar uygulamayla dağıtılmaz: herkes kendi anahtarını girer, main.cjs onu şifreli saklar.
let ipcRenderer = null;
try { ipcRenderer = window.require('electron').ipcRenderer; } catch (_) {}
let apiKey = '';
const keyReady = ipcRenderer
  ? ipcRenderer.invoke('ai-key-load').then(k => { apiKey = apiKey || k || ''; }).catch(() => {})
  : Promise.resolve();

export const hasAiKey = () => !!apiKey;
export const findAiKey = (text) => text.match(/gsk_[A-Za-z0-9]{20,}/)?.[0] || '';

/** Anahtarı Groq'a sorup doğrular, sonra saklar. */
export async function saveAiKey(raw) {
  const key = findAiKey(raw);
  if (!key) return { success: false, error: 'Bu bir Groq anahtarına benzemiyor. Anahtar gsk_ ile başlar.' };
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', { headers: { 'Authorization': `Bearer ${key}` } });
    if (res.status === 401) return { success: false, error: 'Groq bu anahtarı kabul etmedi. Tamamını kopyaladığından emin ol.' };
    if (!res.ok) return { success: false, error: 'Groq şu an cevap vermiyor, birazdan tekrar dene.' };
  } catch (_) {
    return { success: false, error: 'Groq\'a ulaşılamadı. İnternet bağlantını kontrol et.' };
  }
  apiKey = key;
  const persisted = ipcRenderer ? await ipcRenderer.invoke('ai-key-save', key).catch(() => false) : false;
  return { success: true, persisted };
}

export async function deleteAiKey() {
  apiKey = '';
  if (ipcRenderer) await ipcRenderer.invoke('ai-key-save', '').catch(() => {});
}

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
      'Authorization': `Bearer ${apiKey}`,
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

/** Cevap metnini döndürür; anahtar yoksa ya da geçersizse { needKey: sebep } */
export async function askRealAi(userPrompt) {
  await keyReady;
  if (!apiKey) return { needKey: '' };
  try {
    for (const model of GROQ_MODELS) {
      const { status, text } = await askModel(model, userPrompt);
      if (text) return text;
      if (status === 401) return { needKey: 'Kayıtlı anahtar artık geçerli değil, yenisini gir.' };
      if (status === 429) return 'Çok hızlı sorduk, birazdan tekrar dener misin?';
    }
    return 'Şu an bir sorun oluştu, tekrar dener misin?';
  } catch (_) {
    return 'Bağlantı hatası oluştu. İnternet bağlantını kontrol edebilir misin?';
  }
}
