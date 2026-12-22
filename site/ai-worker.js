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

export default {
  async fetch(request, env, ctx) {
    const allowedOrigins = new Set([
      'https://taqareer-platform.appwrite.network',
      'https://shuaibabdulbari86-bit.github.io',
      'http://127.0.0.1:5500'
    ]);
    const origin = request.headers.get('Origin');
    const originAllowed = origin !== null && allowedOrigins.has(origin);
    const corsHeaders = {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    };
    if (originAllowed) corsHeaders['Access-Control-Allow-Origin'] = origin;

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

      const apiKey = env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error('مفتاح Gemini API غير مضمن في Worker Secrets');
        return new Response(JSON.stringify({ error: 'الخدمة غير مهيأة بعد' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }

      const prompt = buildSectionsPrompt(sections, type, title, target, gender);

      const geminiResponse = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          signal: AbortSignal.timeout(27000),
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }],
            generationConfig: {
              temperature: 0.7,
              topP: 0.95,
              maxOutputTokens: 4000,
              responseMimeType: 'application/json'
            }
          })
        }
      );

      if (!geminiResponse.ok) {
        console.error('Gemini API returned HTTP status:', geminiResponse.status);
        return new Response(JSON.stringify({ error: 'فشل في استدعاء نموذج الذكاء الاصطناعي' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }

      const geminiData = await geminiResponse.json();
      const candidate = geminiData.candidates?.[0];
      const aiText = candidate?.content?.parts?.map(part => part.text || '').join('') || '';
      if (!candidate || candidate.finishReason === 'SAFETY' || candidate.finishReason === 'RECITATION') {
        return new Response(JSON.stringify({ error: 'حجب Gemini المحتوى المطلوب. عدّل المدخلات ثم أعد المحاولة.', code: 'BLOCKED' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
      }
      if (candidate.finishReason === 'MAX_TOKENS') {
        return new Response(JSON.stringify({ error: 'رد Gemini اقتُطع قبل اكتماله. قلّل عدد الأقسام ثم أعد المحاولة.', code: 'TRUNCATED' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
      }
      let parsed;
      try { parsed = JSON.parse(aiText); }
      catch (_) {
        return new Response(JSON.stringify({ error: 'أعاد Gemini رداً غير صالح. أعد المحاولة.', code: 'INVALID_JSON' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
      }
      if (!parsed || !parsed.sections || typeof parsed.sections !== 'object' || Array.isArray(parsed.sections)) {
        return new Response(JSON.stringify({ error: 'بنية رد Gemini لا تطابق الأقسام المطلوبة. أعد المحاولة.', code: 'INVALID_SHAPE' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
      }
      const sectionsResult = {};
      for (const section of sections) {
        const value = parsed.sections[section.key];
        const values = section.kind === 'p' ? [value] : value;
        if (section.kind === 'p' && typeof value !== 'string') {
          return new Response(JSON.stringify({ error: 'رد Gemini لا يحتوي فقرة صالحة لكل قسم. أعد المحاولة.', code: 'INVALID_SECTION' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
        }
        if (section.kind === 'list' && (!Array.isArray(value) || value.length === 0 || value.length > 8)) {
          return new Response(JSON.stringify({ error: 'رد Gemini لا يحتوي قائمة صالحة لكل قسم. أعد المحاولة.', code: 'INVALID_SECTION' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
        }
        if (!validDistinctTexts(values, Array.isArray(section.avoid) ? section.avoid : [])) {
          return new Response(JSON.stringify({ error: 'رد Gemini فارغ أو يحتوي تكراراً. أعد المحاولة.', code: 'DUPLICATE_CONTENT' }), { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
        }
        sectionsResult[section.key] = section.kind === 'p' ? value.trim().slice(0, 5000) : value.map(x => x.trim().slice(0, 1200));
      }

      return new Response(JSON.stringify({ sections: sectionsResult, modelVersion: geminiData.modelVersion || null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });

    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        return new Response(JSON.stringify({ error: 'انتهت مهلة الاتصال بخدمة الذكاء الاصطناعي' }), {
          status: 504,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }
      console.error('Worker request failed');
      return new Response(JSON.stringify({ error: 'خطأ في الخادم' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });
    }
  }
};
