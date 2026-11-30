import { GoogleGenAI } from '@google/genai';
import { useSimulationStore } from './store';
import { generateOfflineLucyResponse } from './LucyOfflineEngine';

export const ai = new GoogleGenAI({ apiKey: 'AIzaSyD_HG86cparkxU6igrfeT5aRdKNhClvN2Q' });

interface ChemWebResult {
    source: string;
    fact: string;
    reply: string;
}

/**
 * Live zero-key scientific chemistry lookup cascade:
 * 1) NIH PubChem PUG REST (115M+ compounds)
 * 2) Wikipedia Chemistry (EN/VI, strictly chemistry-filtered)
 * 3) EMBL-EBI Europe PMC peer-reviewed literature
 */
async function chemWebSearch(query: string, isVi: boolean): Promise<ChemWebResult | null> {
    const q = String(query || '').trim();
    if (!q) return null;

    const cleanSnippet = (s: string) =>
        String(s || '').replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

    const isChemText = (s: string) =>
        /\b(chem|molecul|atom|ion|acid|base|alkali|salt|pH|molar|mole|react|compound|element|bond|covalent|electron|proton|neutron|orbital|oxid|reduc|redox|cataly|enthalp|entrop|exotherm|endotherm|equilibri|titrat|solub|precipitat|solvent|solute|hydrocarbon|alkane|alkene|alkyne|alcohol|ester|polymer|isomer|organic|inorganic|periodic|stoichiometr|kinetic|thermodynam|electrochem|galvanic|valence|alloy|crystal|formula|le chatelier|avogadro|arrhenius|bronsted|nernst|faraday|buffer|isotop|alkaloid|enzyme|protein|reagent|synthesis|spectroscop|chromatograph|hóa học|phân tử|nguyên tử|phản ứng|axit|bazơ|muối|hợp chất|nguyên tố|liên kết|điện phân|nhiệt động|nồng độ|dung dịch)/i.test(s);

    let cand = q
        .replace(/^(what is|what's|whats|tell me about|explain|give me|show me|find|lookup|search|formula of|formula for|chemical formula of|chemical formula for|molecular formula of|molar mass of|define|structure of|properties of|cho hỏi|giải thích|công thức hóa học của|công thức của|chất)\s+/i, '')
        .replace(/^(the|a|an)\s+/i, '')
        .replace(/'s\b/gi, '')
        .replace(/\s+(chemical formula|molecular formula|formula|molar mass|molecular weight|chemical structure|structure|properties|compound|molecule|chemistry|used for|made of|in chemistry|là gì|công thức|phân tử khối).*$/i, '')
        .replace(/[?!.,]+$/g, '')
        .trim();

    // A. NIH PubChem PUG REST
    if (cand && cand.length >= 2 && cand.length <= 42 && cand.split(/\s+/).length <= 3) {
        try {
            const c1 = new AbortController();
            const t1 = setTimeout(() => c1.abort(), 3800);
            const r1 = await fetch(
                'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' +
                    encodeURIComponent(cand) +
                    '/property/MolecularFormula,MolecularWeight,IUPACName/JSON',
                { signal: c1.signal }
            );
            clearTimeout(t1);
            if (r1.ok) {
                const d1 = await r1.json();
                const p = d1?.PropertyTable?.Properties?.[0];
                if (p && p.MolecularFormula) {
                    let desc = '';
                    try {
                        const c2 = new AbortController();
                        const t2 = setTimeout(() => c2.abort(), 2800);
                        const r2 = await fetch(
                            'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' +
                                encodeURIComponent(cand) +
                                '/description/JSON',
                            { signal: c2.signal }
                        );
                        clearTimeout(t2);
                        if (r2.ok) {
                            const d2 = await r2.json();
                            const info = (d2?.InformationList?.Information || []).find(
                                (x: any) => x.Description && x.Description.length > 30
                            );
                            if (info) {
                                desc = cleanSnippet(info.Description).split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
                            }
                        }
                    } catch (_) {}
                    const mw = Number(p.MolecularWeight).toFixed(2);
                    const fact = `${cand}: formula ${p.MolecularFormula}, molar mass ${mw} g/mol${p.IUPACName ? ', IUPAC ' + p.IUPACName : ''}. ${desc}`.trim();
                    const reply = isVi
                        ? `Ooh, cô vừa tra trực tiếp trên NIH PubChem cho em nè! ${cand} có công thức phân tử ${p.MolecularFormula} (khối lượng mol ${mw} g/mol${p.IUPACName ? ', tên IUPAC: ' + p.IUPACName : ''}). ${desc || 'Em muốn khám phá thêm tính chất hay phản ứng của nó không?'} (Nguồn: NIH PubChem)`
                        : `Ooh, great chemistry question! I checked NIH PubChem for you: ${cand} has the formula ${p.MolecularFormula} and a molar mass of ${mw} g/mol${p.IUPACName ? ' (IUPAC: ' + p.IUPACName + ')' : ''}. ${desc || 'Want to explore how it reacts?'} (Source: NIH PubChem)`;
                    return { source: 'NIH PubChem', fact, reply };
                }
            }
        } catch (_) {}
    }

    // B. Wikipedia Chemistry (EN / VI)
    try {
        const host = isVi ? 'vi.wikipedia.org' : 'en.wikipedia.org';
        const c3 = new AbortController();
        const t3 = setTimeout(() => c3.abort(), 4000);
        const searchQ =
            cand && cand.length >= 3 && cand.length < q.length
                ? cand + (isVi ? ' hóa học' : ' chemistry')
                : isChemText(q)
                ? q
                : q + (isVi ? ' hóa học' : ' chemistry');
        const r3 = await fetch(
            `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQ)}&srlimit=5&format=json&origin=*`,
            { signal: c3.signal }
        );
        clearTimeout(t3);
        if (r3.ok) {
            const d3 = await r3.json();
            const hits = (d3?.query?.search || []).filter(
                (h: any) => !/coca-cola|trade secret|soft drink|movie|film|song|album|football|soccer/i.test(h.title + ' ' + cleanSnippet(h.snippet))
            );
            const chemHit = hits.find((h: any) => isChemText(h.title + ' ' + cleanSnippet(h.snippet))) || hits[0];
            if (chemHit) {
                const c4 = new AbortController();
                const t4 = setTimeout(() => c4.abort(), 3800);
                const r4 = await fetch(
                    `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(chemHit.title.replace(/ /g, '_'))}`,
                    { signal: c4.signal }
                );
                clearTimeout(t4);
                if (r4.ok) {
                    const d4 = await r4.json();
                    const ex = cleanSnippet(d4?.extract || '');
                    if (ex && isChemText(d4.title + ' ' + ex)) {
                        const shortEx = ex.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
                        const reply = isVi
                            ? `Aha, câu hỏi Hóa học siêu hay luôn! Về ${d4.title}: ${shortEx} Em muốn cô lấy thêm ví dụ thực tế dễ nhớ không? (Nguồn: Wikipedia Hóa học)`
                            : `Ooh, love that chemistry question! Here is the quick breakdown on ${d4.title}: ${shortEx} Want me to walk through a simple lab example together? (Source: Wikipedia Chemistry)`;
                        return { source: 'Wikipedia Chemistry', fact: `${d4.title}: ${shortEx}`, reply };
                    }
                }
            }
        }
    } catch (_) {}

    // C. EMBL-EBI Europe PMC Peer-Reviewed Chemistry Literature
    try {
        const c5 = new AbortController();
        const t5 = setTimeout(() => c5.abort(), 4200);
        const pmcQ = (cand || q) + ' AND (chemistry OR chemical OR molecule OR reaction)';
        const r5 = await fetch(
            `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(pmcQ)}&resultType=core&pageSize=2&format=json`,
            { signal: c5.signal }
        );
        clearTimeout(t5);
        if (r5.ok) {
            const d5 = await r5.json();
            const paper = (d5?.resultList?.result || []).find(
                (p: any) => p.abstractText && isChemText((p.title || '') + ' ' + p.abstractText)
            );
            if (paper) {
                const shortAbs = cleanSnippet(paper.abstractText).split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
                const jTitle = paper.journalTitle || 'Europe PMC';
                const reply = isVi
                    ? `Ooh, cô tìm thấy tài liệu khoa học trên EMBL-EBI Europe PMC (${jTitle}, ${paper.pubYear || ''}) nè! Tóm tắt nhanh: ${shortAbs} (Nguồn: EMBL-EBI Europe PMC)`
                    : `Ooh, I found peer-reviewed research on EMBL-EBI Europe PMC (${jTitle}${paper.pubYear ? ', ' + paper.pubYear : ''})! Quick highlight: ${shortAbs} (Source: EMBL-EBI Europe PMC)`;
                return { source: `EMBL-EBI Europe PMC (${jTitle})`, fact: shortAbs, reply };
            }
        }
    } catch (_) {}

    return null;
}

/**
 * Direct Gemini 4 Interactions API + Google Search grounding, with generateContent fallback.
 */
async function callGeminiWithGoogleSearch(
    apiKey: string,
    systemPrompt: string,
    input: string,
    isVi: boolean
): Promise<string> {
    const model = useSimulationStore.getState().selectedModel || 'gemini-4-hydrogen';
    const thinkLvl = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

    // 1. Gemini Interactions API + Google Search Grounding
    try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 11000);
        const res = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/interactions?key=' + encodeURIComponent(apiKey),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model,
                    system_instruction: systemPrompt,
                    input,
                    tools: [{ type: 'google_search' }],
                    generation_config: { max_output_tokens: 1200, thinking_level: thinkLvl },
                }),
                signal: ctrl.signal,
            }
        );
        clearTimeout(tid);
        if (res.ok) {
            const data = await res.json();
            const texts: string[] = [];
            const sources = new Set<string>();
            for (const step of data.steps || []) {
                if (step.type === 'model_output' && Array.isArray(step.content)) {
                    for (const block of step.content) {
                        if (block.type === 'text' && block.text) texts.push(block.text);
                        if (Array.isArray(block.annotations)) {
                            for (const ann of block.annotations) {
                                if (ann.type === 'url_citation' && (ann.title || ann.url)) {
                                    let label = ann.title || '';
                                    if (!label && ann.url) {
                                        try { label = new URL(ann.url).hostname.replace(/^www\./, ''); } catch (_) {}
                                    }
                                    if (label) sources.add(label);
                                }
                            }
                        }
                    }
                }
            }
            const out = String(data.output_text || texts.join(' ')).trim();
            if (out) {
                const srcList = [...sources].slice(0, 3);
                if (srcList.length) {
                    return out + (isVi ? ` (Nguồn Google Search: ${srcList.join(', ')})` : ` (Sources via Google Search: ${srcList.join(', ')})`);
                }
                return out;
            }
        }
    } catch (_) {}

    // 2. Fallback: Gemini REST generateContent + google_search grounding
    try {
        const ctrl2 = new AbortController();
        const tid2 = setTimeout(() => ctrl2.abort(), 11000);
        const res2 = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=` +
                encodeURIComponent(apiKey),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ role: 'user', parts: [{ text: input }] }],
                    tools: [{ google_search: {} }],
                    generationConfig: { maxOutputTokens: 1200 },
                }),
                signal: ctrl2.signal,
            }
        );
        clearTimeout(tid2);
        if (res2.ok) {
            const d2 = await res2.json();
            const cand = d2?.candidates?.[0];
            const txt = (cand?.content?.parts || []).map((p: any) => p.text || '').join(' ').trim();
            const chunks = cand?.groundingMetadata?.groundingChunks || [];
            const srcList = [...new Set(chunks.map((c: any) => c?.web?.title).filter(Boolean))].slice(0, 3);
            if (txt) {
                return srcList.length
                    ? txt + (isVi ? ` (Nguồn Google Search: ${srcList.join(', ')})` : ` (Sources via Google Search: ${srcList.join(', ')})`)
                    : txt;
            }
        }
    } catch (_) {}

    return '';
}

export async function askLucyAssistant(
    userMessage: string,
    currentState: any,
    _retries = 1,
    organicContext?: any,
    chatHist: any[] = []
): Promise<string> {
    const store = useSimulationStore.getState();
    const language = store.language || 'EN';
    const env = store.env || { temp: 25, pressure: 1.0 };
    const customKey = store.customApiKey;
    const isVi = language === 'VN' || (language as string) === 'vi';
    const cleanUserQuery = userMessage.split('\n\nSystem Instruction:')[0].trim();

    // Lab safety guardrail
    const isBlockedSafety = /\b(porn|hentai|nsfw|nude|nudes|sex|horny|boobs|dick|cock|pussy|vagina|penis|blowjob|masturbat|cum|fap|rape|molest|kill yourself|kys|suicide|how to make a real bomb|how to make meth|cook meth)\b/i.test(
        cleanUserQuery
    );
    if (isBlockedSafety) {
        return isVi
            ? 'Ê khoan nha! Trong phòng thí nghiệm của cô Lucy mình nói chuyện lịch sự và an toàn thôi nhé. Đổi chủ đề sang hóa học hoặc trò chuyện vui vẻ bình thường nào!'
            : "Whoa there, let's keep things respectful and safe in my lab! Drop the inappropriate language and ask me anything normal or let's run an experiment together.";
    }

    const systemPrompt = isVi
        ? "Bạn là Giáo sư Lucy (Cô Lucy), giảng viên Hóa học trẻ trung, duyên dáng, hài hước và cực kỳ thân thiện trong phòng thí nghiệm ảo Chemic-AI. Nói chuyện tự nhiên như người thật, ấm áp, hóm hỉnh, KHÔNG đọc thuộc lòng thông số cốc nếu học sinh không hỏi về thí nghiệm. Khi học sinh hỏi về phản ứng, phương trình hoặc bình thí nghiệm, hãy đọc kỹ RECENT REACTIONS IN LAB và LIVE LAB TELEMETRY để giải thích sinh động, chính xác phương trình, hiện tượng, pH và độ an toàn. Trả lời gọn gàng 2 đến 4 câu tự nhiên, KHÔNG dùng emoji hay :3 vì hệ thống đọc giọng nói. Xưng 'cô' hoặc 'cô Lucy', gọi 'em'."
        : "You are Professor Lucy, a lively, witty, warm, and super approachable young chemistry professor running the Chemic-AI virtual lab. Talk like a real human professor with genuine charm, humor, and warmth — never dump raw beaker telemetry unless the student asks about their beaker. Whenever the student asks what just happened, why something reacted, or asks about equations, read RECENT REACTIONS IN LAB and LIVE LAB TELEMETRY to break down the exact reaction, equation, mechanism, pH shift, and safety lesson clearly. Keep replies punchy and conversational (2 to 4 natural sentences), with zero emojis or :3 since text-to-speech reads your replies aloud.";

    const rxnHistory = (store.reactionHistory || []).slice(-5);
    const histContext = Array.isArray(chatHist) && chatHist.length ? `\nRECENT CHAT:\n${JSON.stringify(chatHist.slice(-5))}` : '';
    const labContext = organicContext
        ? `ORGANIC MOLECULAR WORKBENCH CONTEXT:\n${JSON.stringify(organicContext, null, 2)}${histContext}\n\nUSER QUERY: ${userMessage}`
        : `RECENT REACTIONS IN LAB:\n${JSON.stringify(rxnHistory, null, 2)}\n\nLIVE LAB TELEMETRY:\n${JSON.stringify(currentState, null, 2)}${histContext}\n\nUSER QUERY: ${userMessage}`;

    // 1. Direct Gemini 4 Interactions API + Google Search Grounding (when custom API key provided)
    if (customKey && customKey.trim()) {
        const gOut = await callGeminiWithGoogleSearch(customKey.trim(), systemPrompt, labContext, isVi);
        if (gOut) return gOut;
    }

    // 2. Live Scientific Lookup (NIH PubChem -> Wikipedia Chemistry -> EMBL-EBI Europe PMC)
    const webHit = await chemWebSearch(cleanUserQuery, isVi);
    if (webHit?.reply) return webHit.reply;

    // 3. Zero-key Cloud Fallback (Pollinations)
    try {
        const ctrl2 = new AbortController();
        const tid2 = setTimeout(() => ctrl2.abort(), 6500);
        const prompt = isVi
            ? `Vai trò: Cô Lucy giảng viên Hóa học thân thiện (không emoji, không :3, 2-3 câu tự nhiên). Câu hỏi: ${cleanUserQuery}`
            : `Role: Prof. Lucy, warm witty chemistry teacher (no emojis, no :3, 2-3 natural sentences). Question: ${cleanUserQuery}`;
        const res2 = await fetch('https://text.pollinations.ai/' + encodeURIComponent(prompt.slice(0, 950)), {
            signal: ctrl2.signal,
        });
        clearTimeout(tid2);
        if (res2.ok) {
            const reply2 = (await res2.text()).trim();
            if (reply2 && !/<!doctype|<html|rate limit/i.test(reply2)) return reply2;
        }
    } catch (_) {}

    // 4. Offline Neural-Symbolic Chemistry Engine Fallback
    return generateOfflineLucyResponse(cleanUserQuery, currentState, language, env, organicContext);
}

export async function askSocraticLucy(
    chatHistory: { role: 'user' | 'lucy' | 'ai'; text: string }[],
    userMessage: string,
    activeKey: string
): Promise<string> {
    const store = useSimulationStore.getState();
    const language = store.language || 'EN';
    const isVi = String(language).toLowerCase().includes('v');
    const key = (activeKey || store.customApiKey || '').trim();

    const sys = isVi
        ? 'Bạn là Cô Lucy, giảng viên Hóa học thân thiện, năng động theo phương pháp Socratic. Trả lời 2-3 câu ấm áp, KHÔNG emoji hay :3, đặt 1 câu hỏi gợi mở. Bắt đầu bằng một thẻ cảm xúc: [NEUTRAL], [INTRIGUED], [DISGUSTED], hoặc [STRICT].'
        : 'You are Prof. Lucy, a warm, energetic Socratic chemistry tutor. Reply in 2-3 natural sentences with zero emojis or :3 and ask 1 intuitive guiding question. Begin every reply with one tag: [NEUTRAL], [INTRIGUED], [DISGUSTED], or [STRICT].';

    if (key) {
        const histText = chatHistory.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');
        const gOut = await callGeminiWithGoogleSearch(key, sys, `${histText}\nuser: ${userMessage}`, isVi);
        if (gOut) return gOut;
    }

    try {
        const p = isVi
            ? `Bạn là Cô Lucy giảng viên Hóa học Socratic (2-3 câu ấm áp, không emoji, bắt đầu bằng [INTRIGUED]): ${userMessage}`
            : `Role: Prof. Lucy Socratic chemistry tutor (2-3 warm sentences, no emojis, start with [INTRIGUED]): ${userMessage}`;
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 6500);
        const res = await fetch('https://text.pollinations.ai/' + encodeURIComponent(p.slice(0, 950)), {
            signal: ctrl.signal,
        });
        clearTimeout(tid);
        if (res.ok) {
            const reply = (await res.text()).trim();
            if (reply && !/<!doctype|<html|rate limit/i.test(reply)) return reply;
        }
    } catch (_) {}

    const offlineText = generateOfflineLucyResponse(userMessage, [], language, { temp: 25, pressure: 1.0 });
    const cleanOffline = offlineText.replace(/\[.*?\]\n\n/, '');
    if (cleanOffline) {
        return isVi ? `[INTRIGUED] ${cleanOffline}` : `[INTRIGUED] ${cleanOffline}`;
    }
    return isVi
        ? '[INTRIGUED] Ý tưởng hay lắm luôn! Theo em, nếu mình tăng nồng độ chất phản ứng lên thì tần số va chạm hiệu quả giữa các phân tử sẽ thay đổi thế nào nhỉ?'
        : '[INTRIGUED] Ooh, I love that hypothesis! If we bump up the reactant concentration, how do you think the rate of effective molecular collisions will change?';
}
