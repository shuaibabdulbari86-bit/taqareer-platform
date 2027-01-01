/**
 * Taqareer AI Worker - وسيط آمن بين منصة تقارير ونموذج Gemini AI
 * يخفي مفتاح API في Secrets ولا يكشفه للمستخدمين
 * يستقبل طلبات تعبئة البيانات ويرجعها بالصيغة المتوقعة من الموقع
 */

const REPORT_PROMPTS = {
  'خطة علاجية': `أنت مساعد تربوي متخصص في كتابة خطط علاجية للطلبة الذين يحتاجون دعمًا تعليميًا.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية ومناسبة للمعلمين في المدارس السعودية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب نصًا موجزًا ومفيدًا للمعلمين، ولا تتجاوز 900 كلمة، ولا تضم أي معلومات شخصية real (لا أسماء طلابية حقيقية ولا أسماء مدارس).`,
  
  'تنفيذ استراتيجية تعليمية': `أنت مساعد تربوي متخصص في استراتيجيات التعليم والتعلم.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب نصًا عمليًا قابلًا للتطبيق في الفصل الدراسي، ولا تتجاوز 900 كلمة.`,
  
  'تفعيل يوم عالمي / مناسبة': `أنت مساعد تربوي متخصص في المناسبات وال الأيام العالمية.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب أفكارًا وأنشطة مناسبة للمدرسة، ولا تتجاوز 900 كلمة.`,
  
  'جلسات مجتمعات التعلم': `أنت مساعد تربوي متخصص في مجتمعات التعلم المهنية (PLC).
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب نصًا موجزًا ومفيدًا للمعلمين، ولا تتجاوز 900 كلمة.`,
  
  'تبادل زيارات صفية': `أنت مساعد تربوي متخصص في الإشراف التربوي والزيارات الصفية.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب ملاحظات وتوصيات بناءة للمعلمين، ولا تتجاوز 900 كلمة.`,
  
  'بطاقة أداء معلم': `أنت مساعد تربوي متخصص في تقويم أداء المعلمين.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب نصًا تقويميًا مهنيًا، ولا تتجاوز 900 كلمة.`,
  
  'تقرير حصة': `أنت مساعد تربوي متخصص في توثيق الحصص الدراسية.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب توثيقًا للحصة بما في ذلك الأهداف والأنشطة والتقويم، ولا تتجاوز 900 كلمة.`
};

const DEFAULT_PROMPT = `أنت مساعد تربوي متخصص في كتابة التقارير المدرسية باللغة العربية.
أعد صياغة القسم التالي بلغة عربية تربوية احترافية:
القسم: {sectionLabel}
عنوان التقرير: {title}
الفئة المستهدفة: {target}
النوع: ذكر/أنثى: {gender}

اكتب نصًا موجزًا ومفيدًا، ولا تتجاوز 900 كلمة.`;

function buildPrompt(reportType, sectionLabel, title, target, gender) {
  const template = REPORT_PROMPTS[reportType] || DEFAULT_PROMPT;
  return template
    .replace('{sectionLabel}', sectionLabel || 'القسم')
    .replace('{title}', title || 'تقرير مدرسي')
    .replace('{target}', target || 'الطلبة')
    .replace('{gender}', gender || 'ذكر/أنثى');
}

function buildSectionsPrompt(sections, reportType, title, target, gender) {
  const prompts = sections.map((s, i) => {
    const prompt = buildPrompt(reportType, s.label, title, target, gender);
    const kind = s.kind === 'p' ? 'فقرة مترابطة' : 'قائمة بنود مستقلة';
    const avoid = Array.isArray(s.avoid) ? s.avoid.filter(x => typeof x === 'string' && x.trim()).slice(0, 30) : [];
    return `القسم ${i + 1}:\nالمفتاح: ${s.key}\nالنوع: ${kind}\nالعدد المطلوب: ${s.kind === 'p' ? 1 : Math.max(1, Math.min(8, Number(s.count) || 4))}\nالتعليمات الخاصة بالقسم: ${prompt}\nنصوص يجب تجنب تكرارها أو إعادة صياغتها بشكل قريب: ${JSON.stringify(avoid)}`;
  }).join('\n\n');

  return `أنت مساعد تربوي متخصص في كتابة التقارير المدرسية باللغة العربية.
نوع التقرير: ${reportType}
عنوان التقرير: ${title}
الفئة المستهدفة: ${target}
النوع: ${gender}

${prompts}

المطلوب: أنشئ محتوى أصليًا لكل قسم على حدة بلغة عربية تربوية احترافية ومناسبة للمعلمين في المدارس السعودية، مع التقيد بنوع التقرير والقسم وغرضه.
لا تكرر النصوص المذكورة ضمن نصوص التجنب، ولا تكرر فكرة داخل القائمة بصياغة قريبة. اجعل كل بند في القائمة فكرة عملية مستقلة؛ لا تحذف أفكارًا مختلفة لمجرد تقارب موضوعها.
اكتب فقرة موجزة للقسم من نوع p، أو مصفوفة من البنود للقسم من نوع list. لا تضع عبارات تمهيدية أو Markdown أو نصًا خارج JSON.
لا تضم أي معلومات شخصية حقيقية (لا أسماء طلابية ولا أسماء مدارس).
لا تعرض خطوات التفكير أو المسودات أو البدائل؛ أعد النتيجة النهائية فقط.
لا تخترع نسبًا أو إحصائيات أو أرقامًا أو نتائج كمية لا تدعمها البيانات.

أعد الرد بصيغة JSON فقط بالصيغة التالية:
{
  "sections": {
    "المفتاح_الأول": "نص فقرة صالح",
    "المفتاح_الثاني": ["بند مستقل أول", "بند مستقل ثانٍ"]
  }
}

يجب أن يحتوي sections على كل مفتاح مطلوب مرة واحدة فقط، وأن يطابق نوع القيمة نوع القسم المرسل. أعد عدد البنود المطلوب أو أقل عند عدم وجود أفكار مستقلة كافية.`;
}

function normalizeAiText(value) {
  return String(value || '').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
}

function validDistinctTexts(values, avoid) {
  const seen = (avoid || []).map(normalizeAiText).filter(Boolean);
  for (const value of values) {
    if (typeof value !== 'string' || !value.trim()) return false;
    const normalized = normalizeAiText(value);
    if (!normalized || seen.some(old => {
      if (old === normalized) return true;
      const a = new Set(old.split(/\s+/));
      const b = new Set(normalized.split(/\s+/));
      const union = new Set([...a, ...b]).size;
      const overlap = [...a].filter(word => b.has(word)).length;
      return Math.min(a.size, b.size) >= 4 && union > 0 && overlap / union >= 0.84;
    })) return false;
    seen.push(normalized);
  }
  return true;
}

const GEMMA_MODEL = '@cf/google/gemma-4-26b-a4b-it';
const GEMINI_FALLBACK_MODEL = 'gemini-3.8-flash';
const GEMMA_SYSTEM_PROMPT = `أنت مساعد تربوي متخصص في إعداد التقارير المدرسية باللغة العربية الفصحى.
نفّذ المطلوب مباشرة دون عرض التفكير الداخلي أو المسودات أو البدائل.
أخرج JSON صالحًا فقط وفق البنية والمفاتيح المطلوبة في رسالة المستخدم.
لا تخترع أسماء أو نسبًا أو إحصائيات أو أرقامًا أو نتائج كمية لا تدعمها البيانات.
استخدم لغة تربوية مهنية واضحة، ولا تكرر الأفكار، ولا تضف أي نص خارج JSON.`;

function makeAiError(provider, code, cause) {
  const error = new Error(code || 'AI_PROVIDER_ERROR');
  error.provider = provider;
  error.providerCode = code || 'AI_PROVIDER_ERROR';
  if (cause && typeof cause === 'object') error.cause = cause;
  return error;
}

function getModelText(result) {
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(part => typeof part === 'string' ? part : (part?.text || '')).join('');
  }
  return '';
}

function parseModelJson(text, provider) {
  let source = String(text || '').trim();
  const fenced = source.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) source = fenced[1].trim();
  if (!source) throw makeAiError(provider, 'EMPTY_RESPONSE');

  try {
    const parsed = JSON.parse(source);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('JSON root must be an object');
    }
    return parsed;
  } catch (error) {
    throw makeAiError(provider, 'INVALID_JSON', error);
  }
}

function validateGeneratedSections(parsed, sections, provider) {
  if (!parsed?.sections || typeof parsed.sections !== 'object' || Array.isArray(parsed.sections)) {
    throw makeAiError(provider, 'INVALID_SHAPE');
  }

  const expectedKeys = sections.map(section => section.key);
  const actualKeys = Object.keys(parsed.sections);
  if (actualKeys.length !== expectedKeys.length ||
      expectedKeys.some(key => !Object.prototype.hasOwnProperty.call(parsed.sections, key))) {
    throw makeAiError(provider, 'INVALID_KEYS');
  }

  const result = {};
  for (const section of sections) {
    const value = parsed.sections[section.key];
    const requestedCount = Math.max(1, Math.min(8, Number(section.count) || 4));
    const values = section.kind === 'p' ? [value] : value;

    if (section.kind === 'p' && (typeof value !== 'string' || !value.trim())) {
      throw makeAiError(provider, 'INVALID_SECTION');
    }
    if (section.kind === 'list' &&
        (!Array.isArray(value) || value.length === 0 || value.length > requestedCount || value.length > 8)) {
      throw makeAiError(provider, 'INVALID_SECTION');
    }
    if (!validDistinctTexts(values, Array.isArray(section.avoid) ? section.avoid : [])) {
      throw makeAiError(provider, 'DUPLICATE_OR_EMPTY_CONTENT');
    }

    result[section.key] = section.kind === 'p'
      ? value.trim().slice(0, 5000)
      : value.map(item => item.trim().slice(0, 1200));
  }
  return result;
}

async function runGemma(env, prompt) {
  if (!env.AI || typeof env.AI.run !== 'function') {
    throw makeAiError('gemma', 'AI_BINDING_MISSING');
  }

  let result;
  try {
    result = await env.AI.run(GEMMA_MODEL, {
      messages: [
        { role: 'system', content: GEMMA_SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      chat_template_kwargs: { enable_thinking: false },
      temperature: 0.35,
      top_p: 0.9,
      max_completion_tokens: 4096
    });
  } catch (error) {
    throw makeAiError('gemma', 'INFERENCE_FAILED', error);
  }

  if (result?.success === false || (Array.isArray(result?.errors) && result.errors.length > 0)) {
    throw makeAiError('gemma', 'PROVIDER_REJECTED');
  }

  const text = getModelText(result);
  if (!text.trim()) throw makeAiError('gemma', 'EMPTY_RESPONSE');
  return { text, provider: 'workers-ai', model: result?.model || GEMMA_MODEL, modelVersion: result?.model || GEMMA_MODEL };
}

async function runGeminiFallback(env, prompt) {
  if (!env.GEMINI_API_KEY) throw makeAiError('gemini', 'GEMINI_SECRET_MISSING');

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_FALLBACK_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.GEMINI_API_KEY
        },
        signal: AbortSignal.timeout(27000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${GEMMA_SYSTEM_PROMPT}\n\n${prompt}` }] }],
          generationConfig: {
            temperature: 0.35,
            topP: 0.9,
            maxOutputTokens: 4000,
            responseMimeType: 'application/json'
          }
        })
      }
    );
  } catch (error) {
    const code = error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR';
    throw makeAiError('gemini', code, error);
  }

  if (!response.ok) {
    const errorText = (await response.text().catch(() => '')).slice(0, 800);
    console.error('Gemini fallback HTTP error:', response.status, errorText);
    throw makeAiError('gemini', `HTTP_${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw makeAiError('gemini', 'INVALID_PROVIDER_RESPONSE', error);
  }

  const candidate = data?.candidates?.[0];
  if (!candidate || candidate.finishReason === 'SAFETY' || candidate.finishReason === 'RECITATION') {
    throw makeAiError('gemini', 'BLOCKED');
  }
  if (candidate.finishReason === 'MAX_TOKENS') throw makeAiError('gemini', 'TRUNCATED');

  const text = candidate.content?.parts?.map(part => part.text || '').join('') || '';
  if (!text.trim()) throw makeAiError('gemini', 'EMPTY_RESPONSE');
  return { text, provider: 'gemini-api', model: GEMINI_FALLBACK_MODEL, modelVersion: data.modelVersion || GEMINI_FALLBACK_MODEL };
}

function successResponse(generated, sectionsResult, startedAt, corsHeaders) {
  return new Response(JSON.stringify({
    sections: sectionsResult,
    provider: generated.provider,
    modelVersion: generated.modelVersion || generated.model || null,
    durationMs: Date.now() - startedAt
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', ...corsHeaders }
  });
}

export default {
  async fetch(request, env, ctx) {
    const allowedOrigins = new Set([
      'https://taqareer-platform.appwrite.network',
      'https://shuaibabdulbari86-bit.github.io',
      'http://127.0.0.1:5500',
      'http://localhost:5500',
      'http://127.0.0.1:3000',
      'http://localhost:3000'
    ]);
    const origin = request.headers.get('Origin');
    const originAllowed = origin !== null && allowedOrigins.has(origin);
    const corsHeaders = {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    };
    if (originAllowed) corsHeaders['Access-Control-Allow-Origin'] = origin;

    // ✅ معالج OPTIONS أولاً - قبل أي فحص آخر (إصلاح CORS preflight)
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: originAllowed ? 204 : 403,
        headers: corsHeaders
      });
    }

    if (!originAllowed) {
      return new Response(JSON.stringify({ error: 'الأصل غير مسموح' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'طريقة غير مسموحة' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });
    }

    try {
      const body = await request.json();
      const { type, gender, title, target, sections } = body;

      if (!type || !sections || !Array.isArray(sections) || sections.length === 0 || sections.length > 40 || sections.some(s => !s || typeof s.key !== 'string' || !s.key || !['p', 'list'].includes(s.kind)) || new Set(sections.map(s => s.key)).size !== sections.length) {
        return new Response(JSON.stringify({ error: 'بيانات ناقصة' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }

      const prompt = buildSectionsPrompt(sections, type, title, target, gender);
      const startedAt = Date.now();
      // Validate Gemma output before accepting it. Invalid JSON or an invalid sections shape
      // also triggers the Gemini fallback, not just an inference exception.
      if (env.AI && typeof env.AI.run === 'function') {
        try {
          const generated = await runGemma(env, prompt);
          const parsed = parseModelJson(generated.text, 'gemma');
          const sectionsResult = validateGeneratedSections(parsed, sections, 'gemma');
          console.log('AI generation completed:', generated.provider, generated.model, Date.now() - startedAt, 'ms');
          return successResponse(generated, sectionsResult, startedAt, corsHeaders);
        } catch (error) {
          console.error('Gemma attempt failed:', error?.providerCode || error?.message || 'UNKNOWN');
        }
      } else {
      }

      if (env.GEMINI_API_KEY) {
        try {
          const generated = await runGeminiFallback(env, prompt);
          const parsed = parseModelJson(generated.text, 'gemini');
          const sectionsResult = validateGeneratedSections(parsed, sections, 'gemini');
          console.log('AI generation completed:', generated.provider, generated.model, Date.now() - startedAt, 'ms');
          return successResponse(generated, sectionsResult, startedAt, corsHeaders);
        } catch (error) {
          console.error('Gemini fallback failed:', error?.providerCode || error?.message || 'UNKNOWN');
        }
      }

      const notConfigured = (!env.AI || typeof env.AI.run !== 'function') && !env.GEMINI_API_KEY;
      return new Response(JSON.stringify({
        error: notConfigured
          ? 'لم يتم إعداد أي مزود للذكاء الاصطناعي في Worker.'
          : 'تعذر توليد محتوى صالح من مزودي الذكاء الاصطناعي. أعد المحاولة لاحقًا.',
        code: notConfigured ? 'AI_NOT_CONFIGURED' : 'AI_PROVIDERS_FAILED',
        provider: 'none'
      }), {
        status: notConfigured ? 503 : 502,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });

    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        return new Response(JSON.stringify({ error: 'انتهت مهلة الاتصال بخدمة الذكاء الاصطناعي' }), {
          status: 504,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }
      console.error('Worker request failed:', err?.name || 'Error', err?.message || 'Unknown');
      return new Response(JSON.stringify({ error: 'خطأ في الخادم', code: 'WORKER_ERROR' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });
    }
  }
};
