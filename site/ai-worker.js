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
    return `القسم ${i + 1} (المفتاح: ${s.key}): ${prompt}`;
  }).join('\n\n');

  return `أنت مساعد تربوي متخصص في كتابة التقارير المدرسية باللغة العربية.
نوع التقرير: ${reportType}
عنوان التقرير: ${title}
الفئة المستهدفة: ${target}
النوع: ${gender}

${prompts}

المطلوب: أعد كتابة كل قسم على حدة بلغة عربية تربوية احترافية ومناسبة للمعلمين في المدارس السعودية.
لكل قسم، اكتب نصًا موجزًا ومفيدًا لا يتجاوز 900 كلمة.
إذا كان القسم من نوع "قائمة" (list)، اكتب بنودًا منفصلة كل بند في سطر.
لا تضم أي معلومات شخصية حقيقية (لا أسماء طلابية ولا أسماء مدارس).

أعد الرد بصيغة JSON فقط بالصيغة التالية:
{
  "sections": {
    "المفتاح_الأول": "نص القسم الأول",
    "المفتاح_الثاني": ["بند 1", "بند 2", "بند 3"]
  }
}

تأكد أن المفاتيح تتطابق تمامًا مع مفاتيح الأقسام المرسلة.`;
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

      if (!type || !sections || !Array.isArray(sections) || sections.length === 0) {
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
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }],
            generationConfig: {
              temperature: 0.7,
              topP: 0.95,
              maxOutputTokens: 4000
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
      const aiText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';

      let sectionsResult = {};
      try {
        const jsonMatch = aiText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.sections && typeof parsed.sections === 'object') {
            sectionsResult = parsed.sections;
          }
        }
      } catch (e) {
        console.error('فشل في تحليل JSON من رد Gemini:', e);
        sections.forEach(s => {
          sectionsResult[s.key] = null;
        });
      }

      sections.forEach(s => {
        if (!(s.key in sectionsResult)) {
          sectionsResult[s.key] = null;
        }
      });

      return new Response(JSON.stringify({ sections: sectionsResult }), {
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
