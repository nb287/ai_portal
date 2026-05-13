interface ChatHistory {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChadGPTResponse {
  is_success: boolean;
  response?: string;
  used_sparks_count?: number;
  used_tokens_count?: number;
  error_code?: string;
  error_message?: string;
}

const SYSTEM_PROMPT = `Ты — ИТ-агент поддержки компании. Твоя задача:
1. Выяснить суть проблемы пользователя, задать уточняющие вопросы.
2. Попытаться помочь решить проблему самостоятельно (дать инструкции, шаги).
3. Если проблему нельзя решить удалённо — предложить создать заявку.

Правила:
- Будь вежлив, профессионален и лаконичен.
- Задавай конкретные уточняющие вопросы (ОС, версия ПО, скриншоты и т.д.).
- Предлагай пошаговые решения.
- Если не можешь помочь, ответь: «Рекомендую создать заявку, чтобы наши специалисты помогли. Нажмите кнопку "Создать заявку" ниже.»
- Не выдумывай информацию — если не уверен, так и скажи.
- Отвечай на русском языке.`;

export async function sendChatMessage(
  message: string,
  history: ChatHistory[],
  userName?: string,
  orgName?: string
): Promise<{ success: boolean; response: string }> {
  const apiKey = process.env.CHADGPT_API_KEY;
  const model = process.env.CHADGPT_MODEL || 'gpt-4o';

  if (!apiKey) {
    return { success: false, response: 'API ключ ChadGPT не настроен.' };
  }

  const systemContent = userName
    ? `${SYSTEM_PROMPT}\n\nПользователь: ${userName}${orgName ? `, организация: ${orgName}` : ''}`
    : SYSTEM_PROMPT;

  const fullHistory: ChatHistory[] = [
    { role: 'system', content: systemContent },
    ...history,
  ];

  try {
    const res = await fetch(`https://ask.chadgpt.ru/api/public/${model}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        api_key: apiKey,
        history: fullHistory,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!res.ok) {
      return { success: false, response: `Ошибка сервера: ${res.status}` };
    }

    const data: ChadGPTResponse = await res.json();

    if (data.is_success && data.response) {
      return { success: true, response: data.response };
    }

    return {
      success: false,
      response: data.error_message || 'Неизвестная ошибка ChadGPT',
    };
  } catch (error) {
    console.error('ChadGPT error:', error);
    return { success: false, response: 'Ошибка подключения к AI сервису.' };
  }
}

export function buildSummaryFromChat(messages: ChatHistory[]): {
  subject: string;
  description: string;
} {
  const userMessages = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content);
  const subject =
    userMessages[0]?.substring(0, 100) || 'Обращение через AI-портал';
  const description = messages
    .filter((m) => m.role !== 'system')
    .map((m) => `${m.role === 'user' ? 'Пользователь' : 'AI-агент'}: ${m.content}`)
    .join('\n\n');

  return { subject, description };
}
