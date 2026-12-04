export type LetterLength = 'short' | 'medium' | 'long';
export type LetterTone = 'romântico' | 'emocionante' | 'profundo' | 'divertido' | 'apaixonado';
export type RefineAction =
  | 'regenerate'
  | 'more_emotional'
  | 'more_romantic'
  | 'longer'
  | 'shorter'
  | 'more_natural';

export interface AiLetterInput {
  recipientName: string;
  senderName: string;
  durationText: string;
  occasion: string;
  feelings: string;
  messageGoal: string;
  specialMemory?: string;
  length: LetterLength;
  tone: LetterTone;
  coupleStory?: string;
  variationSeed?: number;
}

export interface AiGeneratedResult {
  title: string;
  content: string;
  provider: 'gemini' | 'openai' | 'contextual-composer';
}

const LENGTH_INSTRUCTIONS: Record<LetterLength, string> = {
  short: 'Escreva uma carta concisa e marcante (cerca de 110 a 160 palavras, 2 a 3 parágrafos).',
  medium: 'Escreva uma carta equilibrada e envolvente (cerca de 200 a 300 palavras, 4 parágrafos).',
  long: 'Escreva uma carta rica, detalhada e inesquecível (cerca de 360 a 500 palavras, 5 a 6 parágrafos).',
};

function buildPrompt(input: AiLetterInput): string {
  return `Você é um escritor literário brasileiro especializado em cartas de amor autênticas, íntimas e nada clichês.
Escreva uma carta personalizada em português do Brasil com base EXATAMENTE nos detalhes reais do casal abaixo:

- Quem escreve: ${input.senderName}
- Quem vai ler: ${input.recipientName}
- Tempo de relacionamento: ${input.durationText}
- Ocasião: ${input.occasion}
- Como ${input.senderName} está se sentindo agora: ${input.feelings}
- O que deseja transmitir: ${input.messageGoal}
- Lembrança especial para citar de forma natural: ${input.specialMemory || 'os momentos simples do dia a dia juntos'}
- Contexto da história do casal: ${input.coupleStory || 'uma história construída com carinho'}
- Tom desejado: ${input.tone}
- Tamanho: ${LENGTH_INSTRUCTIONS[input.length]}

Regras obrigatórias:
1. NÃO use frases genéricas prontas de internet. Cada parágrafo deve refletir o nome, a ocasião, o sentimento e a lembrança informados.
2. Retorne APENAS JSON válido no formato: {"title": "Título curto e poético", "content": "Texto completo da carta com quebras de linha \\n\\n entre parágrafos, saudação inicial e assinatura afetiva de ${input.senderName}"}.`;
}

async function callGeminiJson(prompt: string): Promise<{ title: string; content: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.92,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  return JSON.parse(rawText) as { title: string; content: string };
}

async function callOpenAiJson(prompt: string): Promise<{ title: string; content: string } | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.9,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Responda estritamente com JSON válido contendo title e content.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API HTTP ${response.status}`);
  }
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) return null;
  return JSON.parse(rawText) as { title: string; content: string };
}

function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

function normalizeClause(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1).replace(/[.!?]+$/, '');
}

function composePersonalizedFallback(input: AiLetterInput): { title: string; content: string } {
  const seed = (input.variationSeed ?? Math.floor(Math.random() * 1000)) + input.recipientName.length;
  const recipient = input.recipientName.trim();
  const sender = input.senderName.trim();
  const occasion = input.occasion.trim();
  const feelings = normalizeClause(input.feelings);
  const goal = normalizeClause(input.messageGoal);
  const memory = input.specialMemory ? normalizeClause(input.specialMemory) : '';
  const duration = input.durationText.trim() || 'cada instante juntos';

  const greetingsByTone: Record<LetterTone, string[]> = {
    romântico: [`Meu amor, ${recipient},`, `Para o meu lugar favorito, ${recipient},`, `Querida alma que me acalma, ${recipient},`],
    emocionante: [`${recipient}, meu coração,`, `Meu bem maior, ${recipient},`, `${recipient}, hoje precisei parar tudo por você,`],
    profundo: [`${recipient},`, `Para quem conhece minha versão mais inteira, ${recipient},`, `${recipient}, meu porto seguro,`],
    divertido: [`Ei, ${recipient} (meu crush definitivo),`, `Meu amor, ${recipient},`, `${recipient}, confissão rápida de quem ainda sorri à toa por você:`],
    apaixonado: [`${recipient}, minha paixão,`, `Meu desejo e minha paz, ${recipient},`, `${recipient}, você ainda tira meu fôlego:`],
  };

  const titlesByOccasion = [
    `${occasion}: o que sinto por você, ${recipient}`,
    `Sobre nós, ${duration} depois`,
    `Para guardar em nós — ${occasion}`,
    `Entre ${duration} e tudo que ainda vamos viver`,
  ];

  const openings: Record<LetterTone, string[]> = {
    romântico: [
      `Escrevo nesta ocasião de ${occasion.toLowerCase()}, depois de ${duration} ao seu lado, porque estou sentindo ${feelings}, e nada faz mais sentido do que transformar isso em palavras para você.`,
      `Nesta ocasião de ${occasion.toLowerCase()}, olhando para os nossos ${duration}, parei para observar o quanto carrego ${feelings} dentro do peito só de pensar em nós.`,
    ],
    emocionante: [
      `Se eu pudesse colocar em uma página tudo o que transborda em mim após ${duration} — principalmente ${feelings} — ainda faltaria espaço para o tamanho do que você significa na minha vida.`,
      `Hoje, em meio a ${occasion.toLowerCase()} e celebrando ${duration}, me peguei com os olhos marejados sentindo ${feelings}, grato por dividir a vida com você.`,
    ],
    profundo: [
      `Ao longo de ${duration}, aprendi que amar você não é apenas um sentimento bonito; é uma escolha serena que se renova até quando carrego ${feelings}.`,
      `Em ${duration} caminhando lado a lado, percebi que minha história ganhou raiz em você. Hoje, vivendo ${occasion.toLowerCase()}, sinto ${feelings}.`,
    ],
    divertido: [
      `Olha só onde chegamos depois de ${duration}: eu aqui tentando parecer poético mesmo sentindo ${feelings} toda vez que penso em você!`,
      `Em pleno momento de ${occasion.toLowerCase()} após ${duration} juntos, precisei confessar que estou com ${feelings} — e a culpa continua sendo todinha sua.`,
    ],
    apaixonado: [
      `Mesmo depois de ${duration}, meu coração continua acelerando por você. Hoje, especialmente em ${occasion.toLowerCase()}, estou sentindo ${feelings} e uma vontade imensa de te abraçar forte.`,
      `Você tem ideia do efeito que ainda causa em mim depois de ${duration}? Nesta ${occasion.toLowerCase()}, tudo em mim vibra com ${feelings} por causa do seu jeito.`,
    ],
  };

  const memoryParagraph = memory
    ? pick(
        [
          `Não sai da minha cabeça quando lembro de ${memory}. Naquele instante, entendi em silêncio que era com você que eu queria colecionar todos os meus próximos capítulos.`,
          `Sempre que a rotina corre rápido demais, volto na memória para ${memory}. É impressionante como aquele momento continua vivo e me faz sorrir do nada.`,
        ],
        seed + 1
      )
    : `Cada pequeno gesto seu durante esses ${duration} construiu uma casa dentro de mim onde sempre dá vontade de ficar.`;

  const cleanGoal = goal.replace(/^que\s+/i, '');
  const goalParagraph = pick(
    [
      `O que eu mais queria te dizer hoje é simples e verdadeiro: ${goal}. Quero que você leia isso e nunca tenha dúvida do lugar único que ocupa na minha vida.`,
      `Se esta carta pudesse cumprir um único propósito, seria deixar gravado no seu coração que ${cleanGoal}. Em dias calmos ou intensos, é isso que sustenta o nosso mundo.`,
    ],
    seed + 2
  );

  const storyBridge = input.coupleStory
    ? `Olhando para a nossa história — ${normalizeClause(input.coupleStory)} — vejo o quanto crescemos sem perder a ternura do começo.`
    : `Depois de ${duration}, cada detalhe que construímos juntos só confirma o quanto somos um lar um para o outro.`;

  const closingByTone: Record<LetterTone, string[]> = {
    romântico: [`Obrigado por ser meu hoje e meu amanhã, ${recipient}.\n\nCom todo meu carinho,\n${sender}`],
    emocionante: [`Se depender de mim, ainda vamos celebrar incontáveis capítulos depois de ${duration}.\n\nSempre seu,\n${sender}`],
    profundo: [`Sigo escolhendo você com calma, inteireza e verdade.\n\nCom amor profundo,\n${sender}`],
    divertido: [`Prometo continuar rindo das nossas piadas internas por muitos e muitos anos.\n\nDo seu fã número um,\n${sender}`],
    apaixonado: [`Te quero hoje, amanhã e em todas as versões do nosso futuro.\n\nApaixonadamente seu,\n${sender}`],
  };

  const greeting = pick(greetingsByTone[input.tone], seed);
  const opening = pick(openings[input.tone], seed);
  const closing = pick(closingByTone[input.tone], seed);

  const paragraphs = [greeting, opening];

  if (input.length === 'short') {
    paragraphs.push(`${memory ? memoryParagraph + ' ' : ''}${goalParagraph}`);
  } else if (input.length === 'medium') {
    paragraphs.push(memoryParagraph, goalParagraph);
  } else {
    paragraphs.push(memoryParagraph, storyBridge, goalParagraph);
  }

  paragraphs.push(closing);

  return {
    title: pick(titlesByOccasion, seed),
    content: paragraphs.join('\n\n'),
  };
}

export async function generatePersonalizedLetter(input: AiLetterInput): Promise<AiGeneratedResult> {
  const prompt = buildPrompt(input);
  const preferred = (process.env.AI_PROVIDER || 'gemini').toLowerCase();

  try {
    if (preferred === 'openai' && process.env.OPENAI_API_KEY) {
      const res = await callOpenAiJson(prompt);
      if (res?.content) return { ...res, provider: 'openai' };
    }
    if (process.env.GEMINI_API_KEY) {
      const res = await callGeminiJson(prompt);
      if (res?.content) return { ...res, provider: 'gemini' };
    }
    if (process.env.OPENAI_API_KEY) {
      const res = await callOpenAiJson(prompt);
      if (res?.content) return { ...res, provider: 'openai' };
    }
  } catch (err) {
    console.warn('[AIService] Erro ao consultar provedor externo, usando compositor contextual:', err);
  }

  const fallback = composePersonalizedFallback(input);
  return { ...fallback, provider: 'contextual-composer' };
}

export async function refinePersonalizedLetter(params: {
  currentTitle: string;
  currentContent: string;
  action: RefineAction;
  context?: Partial<AiLetterInput>;
}): Promise<AiGeneratedResult> {
  const actionDirective: Record<RefineAction, string> = {
    regenerate: 'Reescreva com uma abordagem completamente nova e original, preservando os fatos pessoais.',
    more_emotional: 'Torne o texto mais tocante e emocionante, aprofundando a vulnerabilidade e o afeto.',
    more_romantic: 'Deixe a carta ainda mais romântica, poética e envolvente.',
    longer: 'Expanda a carta com mais detalhes sensoriais, lembranças e profundidade (cerca de 35% a 50% maior).',
    shorter: 'Resuma a carta preservando o impacto emocional, os nomes e a lembrança principal.',
    more_natural: 'Deixe a linguagem mais natural, espontânea e pessoal, como uma conversa íntima escrita à mão.',
  };

  const prompt = `Refine a carta de amor abaixo em português do Brasil seguindo esta instrução: ${actionDirective[params.action]}

Título atual: ${params.currentTitle}
Texto atual:
${params.currentContent}

Contexto adicional do casal: ${JSON.stringify(params.context || {})}
Retorne APENAS JSON válido: {"title": "...", "content": "..."}.`;

  try {
    if (process.env.GEMINI_API_KEY) {
      const res = await callGeminiJson(prompt);
      if (res?.content) return { ...res, provider: 'gemini' };
    }
    if (process.env.OPENAI_API_KEY) {
      const res = await callOpenAiJson(prompt);
      if (res?.content) return { ...res, provider: 'openai' };
    }
  } catch (err) {
    console.warn('[AIService] Erro ao refinar com LLM externo, usando refinamento contextual:', err);
  }

  // Refinador contextual local quando sem chave de API externa
  if (params.action === 'regenerate' && params.context?.recipientName && params.context?.senderName) {
    const regenerated = composePersonalizedFallback({
      recipientName: params.context.recipientName,
      senderName: params.context.senderName,
      durationText: params.context.durationText || 'nosso tempo juntos',
      occasion: params.context.occasion || 'Um dia especial',
      feelings: params.context.feelings || 'muito amor',
      messageGoal: params.context.messageGoal || 'o quanto você é especial',
      specialMemory: params.context.specialMemory,
      length: params.context.length || 'medium',
      tone: params.context.tone || 'romântico',
      coupleStory: params.context.coupleStory,
      variationSeed: Date.now() % 997,
    });
    return { ...regenerated, provider: 'contextual-composer' };
  }

  const paragraphs = params.currentContent.split(/\n\s*\n/).filter(Boolean);
  let refinedContent = params.currentContent;

  if (params.action === 'more_emotional') {
    const insert =
      'Às vezes fecho os olhos e agradeço em silêncio por nossos caminhos terem se cruzado — porque nada no mundo substitui a paz que encontro quando você está perto.';
    paragraphs.splice(Math.max(1, paragraphs.length - 1), 0, insert);
    refinedContent = paragraphs.join('\n\n');
  } else if (params.action === 'more_romantic') {
    const insert =
      'Se o tempo pudesse ser medido em sorrisos, os nossos formariam o céu mais bonito que eu já vi.';
    paragraphs.splice(Math.max(1, paragraphs.length - 1), 0, insert);
    refinedContent = paragraphs.join('\n\n');
  } else if (params.action === 'longer') {
    const extra1 =
      'Guardo cada detalhe nosso — o jeito como seu olhar muda quando está feliz, nossas conversas sem pressa e os planos que ainda nem tiramos do papel.';
    const extra2 =
      'Prometo cuidar desse nosso cantinho com paciência, carinho e presença, todos os dias que ainda virão.';
    paragraphs.splice(Math.max(1, paragraphs.length - 1), 0, extra1, extra2);
    refinedContent = paragraphs.join('\n\n');
  } else if (params.action === 'shorter') {
    const first = paragraphs[0] || '';
    const middle = paragraphs[1] || '';
    const last = paragraphs[paragraphs.length - 1] || '';
    refinedContent = [first, middle, last].filter(Boolean).join('\n\n');
  } else if (params.action === 'more_natural') {
    refinedContent = params.currentContent
      .replace(/por nossos caminhos terem se cruzado/gi, 'por ter você comigo')
      .replace(/viverão/gi, 'vão viver');
    if (refinedContent === params.currentContent && paragraphs.length > 1) {
      paragraphs[1] = `Falando bem do fundo do coração: ${paragraphs[1].charAt(0).toLowerCase()}${paragraphs[1].slice(1)}`;
      refinedContent = paragraphs.join('\n\n');
    }
  }

  return {
    title: params.currentTitle,
    content: refinedContent,
    provider: 'contextual-composer',
  };
}

export async function generateDailyDeclaration(params: {
  partner1Name: string;
  partner2Name: string;
  totalDays: number;
  dateKey: string;
}): Promise<{ title: string; message: string; mood: string }> {
  const hash = params.dateKey
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), params.partner1Name.length + params.partner2Name.length);

  const moods = ['romântico', 'terno', 'apaixonado', 'poético', 'grato'];
  const templates = [
    {
      title: 'Um lembrete suave para hoje',
      message: `${params.partner1Name} & ${params.partner2Name}: já são ${params.totalDays} dias escrevendo uma história que só pertence a vocês dois. Que hoje não falte um abraço demorado e um sorriso cúmplice.`,
    },
    {
      title: 'Pequeno bilhete do dia',
      message: `Entre a correria das horas, existe um lugar seguro chamado vocês dois. Aproveitem o dia de hoje para lembrar por que se escolheram desde o primeiro instante.`,
    },
    {
      title: 'Carta rápida de gratidão',
      message: `${params.totalDays} dias juntos provam que o amor mora nos detalhes: no café compartilhado, na mensagem inesperada e na certeza de ter com quem voltar para casa.`,
    },
    {
      title: 'Para iluminar este dia',
      message: `${params.partner1Name} e ${params.partner2Name}, que hoje vocês encontrem mais um motivo para rir juntos e guardar uma nova lembrança no coração.`,
    },
    {
      title: 'Nosso universo em movimento',
      message: `Cada segundo que passa no contador de vocês é a prova viva de que o carinho construído com verdade fica ainda mais bonito com o tempo.`,
    },
  ];

  const chosen = templates[hash % templates.length];
  return {
    title: chosen.title,
    message: chosen.message,
    mood: moods[hash % moods.length],
  };
}
