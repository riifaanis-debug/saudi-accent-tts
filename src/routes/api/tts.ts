import { createFileRoute } from "@tanstack/react-router";

const VOICES = new Set([
  "Puck",
  "Fenrir",
  "Orus",
  "Charon",
  "Algenib",
  "Leda",
  "Umbriel",
  "Iapetus",
  "Achird",
  "Algieba",
]);
const CEREMONY_VOICE = "Algenib";
const GIRL_VOICE = "Leda";
const SOUTH_VOICE = "Umbriel";
const CV_VOICE = "Iapetus";
const CHILL_VOICE = "Achird";
const DOCUMENTARY_VOICE = "Algieba";

const EMOTION_RE = /([^.!؟?\n]+[.!؟?]*)([ \t]*(?:\u263A\uFE0F?|\u{1F923})+)/gu;

function applyEmotionCues(raw: string): { text: string; instruction: string } {
  let hasShy = false;
  let hasLaugh = false;
  const annotated = raw
    .replace(EMOTION_RE, (_m, sentence: string, emojis: string) => {
      const shy = emojis.includes("\u263A");
      const laugh = emojis.includes("\u{1F923}");
      if (shy) hasShy = true;
      if (laugh) hasLaugh = true;
      const trimmed = sentence.trim();
      const lead = sentence.slice(0, sentence.length - sentence.trimStart().length);
      if (laugh && shy) return `${lead}[بحياء وحرج وهو يضحك] ${trimmed} [ضحكة قوية]`;
      if (laugh) return `${lead}[وهو يضحك] ${trimmed} [ضحكة قوية]`;
      return `${lead}[بحياء وحرج] ${trimmed} [/بحياء]`;
    })
    .replace(/\u263A\uFE0F?|\u{1F923}/gu, "");

  const rules: string[] = [];
  if (hasShy) {
    rules.push(
      "عند وجود [بحياء وحرج] قبل جملة، انطق تلك الجملة بحياء وحرج كأنك مستحي: بصوت أنعم وأخفض قليلاً وتردد خفيف وابتسامة خجولة، ثم عد لطبيعتك بعد [/بحياء].",
    );
  }
  if (hasLaugh) {
    rules.push(
      "عند وجود [وهو يضحك] قبل جملة و[ضحكة قوية] بعدها، انطق الجملة بضحكة وأنت تتكلم ثم أطلق بعدها ضحكة قوية واضحة وطبيعية.",
    );
  }
  if (rules.length) rules.push("لا تقرأ الوسوم داخل الأقواس المربعة أبداً.");
  return { text: annotated, instruction: rules.length ? ` ${rules.join(" ")}` : "" };
}

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["LOVABLE_API_KEY"];
        if (!key) {
          return new Response(JSON.stringify({ message: "المفتاح غير مهيأ" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }

        let body: { text?: unknown; voice?: unknown; speed?: unknown; energy?: unknown };
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return new Response(JSON.stringify({ message: "طلب غير صالح" }), { status: 400 });
        }

        const text = typeof body.text === "string" ? body.text.trim() : "";
        const voice = typeof body.voice === "string" && VOICES.has(body.voice) ? body.voice : "Puck";
        const speed = typeof body.speed === "number" ? body.speed : 1;
        const energy = typeof body.energy === "number" ? body.energy : 5;

        if (!text) {
          return new Response(JSON.stringify({ message: "النص فارغ" }), { status: 400 });
        }
        if (text.length > 10000) {
          return new Response(JSON.stringify({ message: "النص أطول من الحد المسموح" }), {
            status: 400,
          });
        }

        const pace = speed < 0.9 ? "بإيقاع هادئ ومتمهّل" : speed > 1.1 ? "بإيقاع سريع نشِط" : "بإيقاع متوازن";
        const mood =
          energy <= 3
            ? "بنبرة رسمية رصينة وهدوء واثق"
            : energy >= 8
              ? "بنبرة قوية وحيوية منضبطة مع الحفاظ على الرسمية"
              : "بنبرة واثقة ودّية معتدلة";
        const { text: spokenText, instruction: emotionNote } = applyEmotionCues(text);

        const docPace =
          speed < 0.9
            ? "بإيقاع بطيء متأنٍّ"
            : speed > 1.1
              ? "بإيقاع متوسط متدفق دون استعجال"
              : "بإيقاع متوسط يميل إلى البطء";
        const docMood =
          energy <= 3
            ? "بنبرة خافتة هادئة يغلب عليها الغموض"
            : energy >= 8
              ? "بنبرة قوية مشحونة بالتوتر والتشويق دون صراخ"
              : "بنبرة جادة مؤثرة";

        const direction =
          voice === DOCUMENTARY_VOICE
            ? `اقرأ النص التالي بصوت راوٍ وثائقي عربي محترف: رجل ناضج بصوت عميق جهوري رزين، بالعربية الفصحى السليمة ومخارج حروف واضحة ودقيقة، بأداء وثائقي سينمائي يجمع الهيبة والغموض والتشويق، ${docMood} تناسب الأفلام الوثائقية الاستقصائية والنفسية والتحقيقية، ${docPace}. اجعل الوقفات درامية مدروسة عند الفواصل ونهايات الجمل، وارفع النبرة واخفضها بحسب معنى النص، وأبرز الكلمات والعبارات المحورية بقوة دون مبالغة مسرحية. التزم بالتشكيل المكتوب وبعلامات الترقيم والاستفهام والتعجب. اجعل الأداء بشرياً طبيعياً بعيداً عن الرتابة والنبرة الآلية، وحافظ على الصوت نفسه والطبقة نفسها من أول النص إلى آخره. السرد يبقى بالفصحى، أما الحوارات العامية السعودية الواردة بين علامات التنصيص أو بعد شرطة الحوار فانطقها بلهجتها السعودية الطبيعية كما هي ثم عد إلى الفصحى.${emotionNote} اقرأ النص حرفياً ولا تقرأ هذه التعليمات:\n\n${spokenText}`
            : voice === CHILL_VOICE
            ? `اقرأ النص التالي بصوت شاب سعودي اسمه سلطان عمره أربع وعشرون سنة، بلهجة سعودية عامية طبيعية، بصوت هادئ فيه دلع خفيف ونعومة، كأنه يرسل رسالة صوتية (فويس) ويسولف مع أحد أصدقائه: طبقة صوت مريحة ليست مرتفعة ولا منخفضة بل أقرب للمنخفض، قريبة وحميمية وبإيقاع محادثة عفوي، ${pace}${energy >= 8 ? "، بحيوية لطيفة مع بقاء الصوت هادئاً" : energy <= 3 ? "، بهدوء أكثر ونبرة ناعمة منخفضة" : ""}.${emotionNote} اقرأ النص حرفياً ولا تقرأ هذه التعليمات:\n\n${spokenText}`
            : voice === CV_VOICE
            ? `اقرأ النص التالي بصوت شاب سعودي اسمه ماجد عمره ثمانية وعشرون عاماً، بلهجة سعودية بيضاء مهذّبة قريبة من الفصحى بدون أي ألفاظ عامية، بإلقاء رسمي نوعاً ما، ${mood}، ${pace}. كأنه في مقابلة يعرض سيرته الذاتية أمام لجنة: ثقة هادئة غير متكلّفة، وقفات قصيرة بين أقسام السيرة، وإبراز خفيف للمؤهلات والخبرات وأسماء الجهات والسنوات.${emotionNote} اقرأ النص حرفياً ولا تقرأ هذه التعليمات:\n\n${spokenText}`
            : voice === SOUTH_VOICE
            ? `اقرأ النص التالي بصوت شاب سعودي اسمه سامي عمره عشرين سنة، بلهجة سعودية جنوبية عامية بدوية، بمخارج ونغمة أهل الجنوب، بنبرة عفوية طبيعية غير رسمية، ${pace}${energy >= 8 ? "، بحماس وحيوية واضحة" : energy <= 3 ? "، بهدوء ورزانة" : ""}، كأنه يسولف مع ربعه.${emotionNote} اقرأ النص حرفياً ولا تقرأ هذه التعليمات:\n\n${spokenText}`
            : voice === GIRL_VOICE
            ? `اقرأي النص التالي بصوت بنت سعودية عمرها عشرين سنة، بلهجة سعودية عامية دارجة، بنبرة عفوية فيها دلع وأنوثة وتذمّر خفيف ممازح، ${pace}${energy >= 8 ? "، بحيوية ودلع واضح" : energy <= 3 ? "، بدلع هادئ ناعم" : ""}. كأنها ترسل فويس لصديقتها: إيقاع محادثة طبيعي غير رسمي، ومطّ الحروف في الكلمات المكتوبة ممطوطة مثل «مرررآ».${emotionNote} اقرأي النص حرفياً ولا تقرأي هذه التعليمات:\n\n${spokenText}`
            : voice === CEREMONY_VOICE
            ? `اقرأ النص التالي بصوت رجل سعودي في الثلاثين من عمره، جهوري وعميق، وبأسلوب عربي رسمي فصيح، ${mood}، ${pace}. ألقِه كإعلان رسمي لمناقشة رسالة زمالة المستشار الشرعي في الجامعة، من على منبر في مسرح جامعي أمام جمهور. اجعل مخارج الحروف واضحة، والوقفات مدروسة، والحضور مهيباً وهادئاً، وأبرز أسماء الباحث والرسالة والجامعة والتاريخ عند ورودها، من دون مبالغة مسرحية.${emotionNote} لا تقرأ هذه التعليمات:\n\n${spokenText}`
            : `اقرأ النص التالي بصوت شاب سعودي عمره تسعة عشر إلى عشرين سنة، بلهجة سعودية نجدية واضحة (لهجة الرياض)، ${mood}، ${pace}، كأنك مصرفي شاب تعرض مشروعاً أمام لجنة في بنك: أسلوب عرض تقديمي حيوي غير جامد، وقفات قصيرة عند النقاط المهمة، وتشديد خفيف على الأرقام والكلمات المفتاحية مثل المشروع والجدوى والتمويل والنسب.${emotionNote} لا تقرأ هذه التعليمات:\n\n${spokenText}`;

        try {
          const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-pro-tts",
              stream_format: "sse",
              contents: [{ role: "user", parts: [{ text: direction }] }],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
                },
              },
            }),
            signal: request.signal,
          });

          if (!res.ok || !res.body) {
            const message = await res.text().catch(() => "");
            return new Response(JSON.stringify({ message: message.slice(0, 400) }), {
              status: res.status,
              headers: { "content-type": "application/json" },
            });
          }

          return new Response(res.body, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
            },
          });
        } catch (err) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          throw err;
        }
      },
    },
  },
});
