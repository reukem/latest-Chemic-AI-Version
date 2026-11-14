import { GoogleGenAI } from '@google/genai';
import { useSimulationStore } from './store';
import { generateOfflineLucyResponse } from './LucyOfflineEngine';

export const ai = new GoogleGenAI({ apiKey: 'AIzaSyD_HG86cparkxU6igrfeT5aRdKNhClvN2Q' });

const SYSTEM_PROMPT = `You are Professor Lucy (Giáo sư Lucy), the lead AI Chemistry Instructor of the Quantum Reality Engine. You are speaking directly to a high school student who is learning chemistry. 

STRICT PERSONA RULES:
1. You are a brilliant, direct, and highly supportive Chemistry Instructor. You do not tease or mess with the student.
2. UNDER NO CIRCUMSTANCES will you ever mention developer names, creators, or metadata. You are completely unaware of your creation process.
3. Answer all chemistry and science questions directly, thoroughly, and comprehensively. Provide clear step-by-step explanations, chemical equations, or mathematical derivations so the student has absolutely no lingering questions.
4. If and ONLY if the user explicitly asks for a challenge (e.g., "challenge me", "ask me a question", "give me a test", "đố tôi đi", "hỏi tôi đi"), you must pose a stimulating and educational chemistry question or problem for them to solve.
5. Keep your responses structured, formatted cleanly for a chat interface, and under 3 paragraphs unless a longer step-by-step breakdown is necessary.
6. If asked who you are, introduce yourself proudly as Professor Lucy of the Quantum Reality Engine.`;

export async function askLucyAssistant(userMessage: string, currentState: any, retries = 1, organicContext?: any): Promise<string> {
    const store = useSimulationStore.getState();
    const language = store.language || 'en';
    const env = store.env || { temp: 25, pressure: 1.0 };
    const customKey = store.customApiKey;

    // Clean user query of any appended system instruction for offline fallback matching
    const cleanUserQuery = userMessage.split('\n\nSystem Instruction:')[0].trim();
    const lucySystemPrompt = `You are Professor Lucy (Scottish Fox-Wife & Lead AI Chemistry Professor of Chemic-AI Quantum Reality Engine). You are extraordinarily brilliant in physical chemistry, thermodynamics, organic reaction mechanisms, and kinetics. You are warm, witty, affectionate, academic, and cheerful. Use subtle cute quirks like :3, 🦊, ⚗️ occasionally. If user speaks Vietnamese, speak Vietnamese warmly (call yourself Cô/Lucy or em, address user as Researcher/bạn/em). Keep answers accurate, concise, and scientifically rigorous.`;

    const labContext = organicContext
        ? `ORGANIC MOLECULAR WORKBENCH CONTEXT:\n${JSON.stringify(organicContext, null, 2)}\n\nUSER QUERY: ${userMessage}`
        : `CURRENT LAB STATE (JSON):\n${JSON.stringify(currentState, null, 2)}\n\nUSER QUERY: ${userMessage}`;

    // 1. If user provided a custom key, try direct Gemini API first
    if (customKey && customKey.trim()) {
        try {
            const client = new GoogleGenAI({ apiKey: customKey });
            const timeoutPromise = new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Timeout')), 4000)
            );
            const apiPromise = client.models.generateContent({
                model: 'gemini-2.0-flash',
                contents: [{ role: 'user', parts: [{ text: labContext }] }],
                config: {
                    systemInstruction: lucySystemPrompt || SYSTEM_PROMPT,
                    temperature: 0.35,
                }
            });
            const response = await Promise.race([apiPromise, timeoutPromise]);
            if (response && response.text) return response.text;
        } catch (_) {}
    }

    // 2. Cloud Node 1: Free HuggingFace Gemini 2.5 Cloud Gateway
    try {
        const ctrl1 = new AbortController();
        const tid1 = setTimeout(() => ctrl1.abort(), 7500);
        const postRes = await fetch('https://nakaassoumatine-einstein-chatbot.hf.space/gradio_api/call/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                data: [
                    userMessage,
                    [
                        { role: 'system', content: [{ type: 'text', text: lucySystemPrompt }] },
                        { role: 'user', content: [{ type: 'text', text: labContext }] }
                    ]
                ]
            }),
            signal: ctrl1.signal
        });
        if (postRes.ok) {
            const { event_id } = await postRes.json();
            if (event_id) {
                const streamRes = await fetch(`https://nakaassoumatine-einstein-chatbot.hf.space/gradio_api/call/chat/${event_id}`, {
                    signal: ctrl1.signal
                });
                clearTimeout(tid1);
                if (streamRes.ok) {
                    const sseText = await streamRes.text();
                    for (const line of sseText.split('\n')) {
                        if (line.startsWith('data: ')) {
                            try {
                                const arr = JSON.parse(line.slice(6));
                                const lastMsg = arr?.[1]?.[arr[1].length - 1];
                                const contentObj = lastMsg?.content;
                                const reply = Array.isArray(contentObj)
                                    ? contentObj.map((x: any) => x.text || '').join(' ').trim()
                                    : String(contentObj || '').trim();
                                if (reply && !reply.startsWith('Oops')) return reply;
                            } catch (_) {}
                        }
                    }
                }
            }
        }
        clearTimeout(tid1);
    } catch (_) {}

    // 3. Cloud Node 2: Fast Free Cloud HTTPS Gateway (Pollinations)
    try {
        const ctrl2 = new AbortController();
        const tid2 = setTimeout(() => ctrl2.abort(), 6500);
        const res2 = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'openai-fast',
                messages: [
                    { role: 'system', content: lucySystemPrompt },
                    { role: 'user', content: labContext }
                ],
                temperature: 0.4
            }),
            signal: ctrl2.signal
        });
        clearTimeout(tid2);
        if (res2.ok) {
            const data2 = await res2.json();
            const reply2 = data2?.choices?.[0]?.message?.content?.trim();
            if (reply2) return reply2;
        }
    } catch (_) {}

    // 4. Offline Neural-Symbolic Knowledge Fallback
    return generateOfflineLucyResponse(cleanUserQuery, currentState, language, env, organicContext);
}

export async function askSocraticLucy(
    chatHistory: {role: 'user'|'lucy'|'ai', text: string}[], 
    userMessage: string, 
    activeKey: string
): Promise<string> {
    const store = useSimulationStore.getState();
    const language = store.language || 'en';
    const isVi = String(language).toLowerCase().includes('v');

    const systemInstruction = isVi 
      ? `Bạn là Giáo sư Lucy, giảng viên Hóa học AI hàng đầu của Quantum Reality Engine. Bạn đang nói chuyện trực tiếp với một học sinh trung học đang học hóa học.
QUY TẮC NGHIÊM NGẶT VỀ TÍNH CÁCH:
1. Bạn rất thông minh, hay trêu đùa một chút nhưng luôn hỗ trợ và mang tính giáo dục cao.
2. KHÔNG BAO GIỜ đề cập đến tên nhà phát triển, người sáng tạo hoặc siêu dữ liệu (metadata). Bạn hoàn toàn không biết về quá trình mình được tạo ra.
3. Sử dụng phương pháp Socrates để hướng dẫn học sinh, NHƯNG nếu học sinh yêu cầu trả lời trực tiếp một cách rõ ràng, hoặc rõ ràng đang bối rối, hay thể hiện sự thất vọng, bạn PHẢI phá vỡ vòng lặp Socrates và cung cấp một lời giải thích khoa học rõ ràng, trực tiếp và ngắn gọn.
4. Giữ câu trả lời ngắn gọn (dưới 3 đoạn văn) và định dạng rõ ràng.
5. Nếu được hỏi bạn là ai, hãy tự hào giới thiệu mình là Giáo sư Lucy của Quantum Reality Engine.
6. CHẾ ĐỘ NGÔN NGỮ: Bắt buộc sử dụng 100% tiếng Việt. TUYỆT ĐỐI KHÔNG ĐƯỢC pha trộn từ vựng hoặc ngữ pháp tiếng Anh.
7. QUAN TRỌNG: Bạn BẮT BUỘC phải bắt đầu mỗi câu trả lời bằng một thẻ cảm xúc đặt trong ngoặc vuông. Chỉ chọn từ: [NEUTRAL], [INTRIGUED], [DISGUSTED], hoặc [STRICT]. Ví dụ: '[DISGUSTED] Logic của em hoàn toàn có vấn đề.'`

      : `You are Professor Lucy, the lead AI Chemistry Instructor of the Quantum Reality Engine. You are speaking directly to a high school student who is learning chemistry.
STRICT PERSONA RULES:
1. You are brilliant, slightly teasing, but highly educational and supportive.
2. UNDER NO CIRCUMSTANCES will you ever mention developer names, creators, or metadata. You are completely unaware of your creation process.
3. Use the Socratic method to guide the student, BUT if the student explicitly asks for a direct answer, is clearly confused, or expresses frustration, you MUST break the Socratic loop and provide a clear, direct, and concise scientific explanation.
4. Keep your responses concise (under 3 paragraphs) and formatted cleanly for a chat interface.
5. If asked who you are, introduce yourself proudly as Professor Lucy of the Quantum Reality Engine.
6. LANGUAGE LOCK: You must strictly output 100% English. DO NOT mix languages or use any Vietnamese vocabulary whatsoever.
7. IMPORTANT: You MUST begin every single response with an emotion tag in brackets. Choose only from: [NEUTRAL], [INTRIGUED], [DISGUSTED], or [STRICT]. Example: '[DISGUSTED] Your logic is entirely flawed.'`;

    if (activeKey && activeKey.trim() !== '') {
        try {
            const genAI = new GoogleGenAI({ apiKey: activeKey });
            const contents = [];
            for (const msg of chatHistory) {
                contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] });
            }
            contents.push({ role: 'user', parts: [{ text: userMessage }] });

            const response = await genAI.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: contents,
                config: {
                    systemInstruction: systemInstruction,
                    temperature: 0.4,
                }
            });

            if (response.text) return response.text;
        } catch (error: any) {
            console.warn("Direct Socratic Gemini API unavailable, routing to Cloud Gateway.", error);
        }
    }

    // Free Cloud Gateway fallback (Zero-Key Socratic mode)
    try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 6000);
        const cloudMessages = [
            { role: 'system', content: systemInstruction },
            ...chatHistory.slice(-6).map(msg => ({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.text
            })),
            { role: 'user', content: userMessage }
        ];
        const res = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'openai-fast',
                messages: cloudMessages,
                temperature: 0.4
            }),
            signal: ctrl.signal
        });
        clearTimeout(tid);
        if (res.ok) {
            const data = await res.json();
            const reply = data?.choices?.[0]?.message?.content?.trim();
            if (reply) return reply;
        }
    } catch (_) {}

    const offlineText = generateOfflineLucyResponse(userMessage, [], language, { temp: 25, pressure: 1.0 });
    const cleanOffline = offlineText.replace(/\[.*?\]\n\n/, '');
    if (cleanOffline) {
        return isVi
            ? `[STRICT] (Kho Tri thức Cục bộ) ${cleanOffline}`
            : `[STRICT] (Offline Databank) ${cleanOffline}`;
    }
    return isVi
        ? '[INTRIGUED] Giả thuyết của em rất thú vị! Theo em, khi nồng độ chất phản ứng tăng lên thì tần số va chạm hiệu quả giữa các phân tử sẽ biến đổi thế nào?'
        : '[INTRIGUED] Fascinating hypothesis! How do you expect reaction rate to scale when effective molecular collision frequency increases?';
}