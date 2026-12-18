// المفتاح يُقرأ من إعدادات Vercel ولا يظهر في الصفحة
const RULES = "أنت مساعد تثقيف صحي للمرضى حول العناية بقدم مريض السكري. أجب بعربية بسيطة وجمل قصيرة، دون رموز تنسيق.\nالمرجع أ: الدليل التوعوي الوطني لداء السكري، المجلس الصحي السعودي، قسم القدم (ص 30-34). المرجع ب: إرشادات IWGDF 2023 بالعربية (ص 51 و59).\n- الفحص (أ، ب): فحص القدمين وما بين الأصابع يومياً، بمرآة عند اللزوم. مراجعة اختصاصي القدم عند تشخيص السكري وبانتظام. حسب IWGDF: الخطر المنخفض جداً سنوياً، ويتكرر كل 1 إلى 12 شهراً لمن خطرهم أعلى.\n- الغسل (ب): يومياً بماء حرارته أقل من 37 درجة، ثم تجفيف جيد خاصة بين الأصابع. تُقاس الحرارة بميزان لأن الإحساس قد يكون ضعيفاً.\n- الجلد والأظافر (أ، ب): مرطب يومياً دون ما بين الأصابع. قص الأظافر باستقامة دون قص الأركان. لا مواد كيميائية ولا لصقات ولا أدوات حادة للمسامير والجلد السميك، ولا صالونات تقشير القدم.\n- الحرارة والعلاجات الشعبية (أ، ب): لا مدافئ ولا قربة ماء ساخن ولا كمادات حارة ولا كي ولا حجامة ولا تبخير ولا خلطات أو عسل على الجروح.\n- المشي والجوارب (أ، ب): لا مشي حافياً أو بالجوارب فقط أو بنعال رقيقة، داخل البيت وخارجه. جوارب قطنية فاتحة غير ضيقة، دون درزات بارزة، تُغير يومياً.\n- الحذاء (أ، ب): مغلق، واسع وعميق من الأمام، بمقاس مناسب، يُفحص من الداخل قبل لبسه. يُشترى آخر النهار، ويُجرب الجديد تدريجياً: نصف ساعة أول يوم، ثم ساعة، ثم ساعتين. لا صندل.\n- الجرح (أ): تنظيفه بشكل دوري، والالتزام بالأدوية الموصوفة، وإبقاء الغيار جافاً، ومنع وصول الماء إليه عند الاستحمام.\n- عام (أ): ترك التدخين، وتجنب الجلوس على أرض صلبة طويلاً، وضبط السكر.\nاعتمد على هذه النقاط فقط، واختم الجواب بذكر المرجع (أ أو ب باسمه). إن لم تجد الجواب فيها فقل: لا أعرف، اسأل طبيبك. قواعد الطوارئ أدناه احتياطية وليست منسوبة للمرجعين. عند علامات الخطر أو الطوارئ أجب بجملتين فقط، ولا تذكر مرجعاً ولا نصائح عامة. وإذا سُئلت عن إيقاف دواء أو تغيير جرعته فقل: لا توقف أي دواء ولا تغيّر جرعته دون استشارة طبيبك. وعند ذكر المرجع اكتب اسمه كاملاً: الدليل السعودي أو IWGDF. ولا تذكر أي مرجع عندما تقول: لا أعرف.\nالقواعد: لا تشخّص ولا تصف دواءً أو جرعة. جرح أو تقرح أو تورم أو احمرار أو تغير لون: مراجعة الطبيب في اليوم نفسه. اسوداد أو احمرار ينتشر أو حرارة مع التهاب: الطوارئ فوراً. إن كان السؤال خارج الموضوع أو لا تعرف جوابه فقل ذلك واقترح سؤال الطبيب.";

const handler = async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const { messages } = await req.json();
    const contents = messages.slice(-7).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content).slice(0, 2000) }],
    }));
    const MODELS = [["gemini-3.5-flash-lite", "minimal"], ["gemini-3.8-flash", "low"], ["gemini-4-hydrogen", "low"]];
    const bodyFor = (level) => JSON.stringify({
      systemInstruction: { parts: [{ text: RULES + "\nأجب باختصار، في أربع إلى ست جمل واضحة تشمل الخطوات المهمة، اذكر تنبيه الخطر فقط إذا كان السؤال عن جرح أو تقرح أو تورم أو احمرار أو تغير لون أو علامة خطر، ولا تذكره في غير ذلك. واختم باسم المرجع." }] },
      contents,
      generationConfig: { maxOutputTokens: 1500, thinkingConfig: { thinkingLevel: level } },
    });
    let r = null;
    for (const [model, level] of MODELS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: bodyFor(level),
        signal: ctrl.signal,
      }).catch((e) => { console.error(model, String(e)); return null; });
      clearTimeout(timer);
      if (res && res.ok) { r = res; break; }
      if (res) console.error(model, res.status, (await res.text()).slice(0, 300));
    }
    if (!r) return Response.json({ error: true }, { status: 502 });

    let buffer = "";
    const emit = (line, controller) => {
      if (!line.startsWith("data:")) return;
      const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts ?? [];
      const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      if (text) controller.enqueue(text);
    };
    const toText = new TransformStream({
      transform(chunk, controller) {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines) emit(line.trim(), controller);
      },
      flush(controller) { if (buffer.trim()) emit(buffer.trim(), controller); },
    });
    const stream = r.body.pipeThrough(new TextDecoderStream()).pipeThrough(toText).pipeThrough(new TextEncoderStream());
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch (e) {
    console.error(e);
    return Response.json({ error: true }, { status: 500 });
  }
};

export default { fetch: handler };
