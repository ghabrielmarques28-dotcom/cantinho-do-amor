import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, PlanCode, UserRole, LetterStatus, SurpriseType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Configurações globais da plataforma (White-label)
  await prisma.platformSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      siteName: 'Nosso Cantinho',
      tagline: 'Um mundo particular feito para duas pessoas.',
      logoEmoji: '💌',
      primaryBrandColor: '#be123c',
      allowRegistrations: true,
      maintenanceMode: false,
      defaultMaxStorageMb: 100,
      featureFlagsJson: JSON.stringify({
        aiLetters: true,
        timeCapsule: true,
        backgroundMusic: true,
        pixCheckout: true,
      }),
    },
  });

  // 2. Planos (Gratuito e Premium)
  const freePlan = await prisma.plan.upsert({
    where: { code: PlanCode.FREE },
    update: {},
    create: {
      code: PlanCode.FREE,
      name: 'Cantinho Essencial',
      description: 'Ideal para começar o universo do casal com contador, cartas manuais, datas e fotos essenciais.',
      priceMonthlyCents: 0,
      priceYearlyCents: 0,
      maxPhotos: 30,
      maxStorageMb: 100,
      maxAiLettersMonth: 3,
      allowAi: true,
      allowScheduledLetters: true,
      allowCustomThemes: false,
      allowMusic: false,
      allowFullTimeline: true,
      isActive: true,
    },
  });

  const premiumPlan = await prisma.plan.upsert({
    where: { code: PlanCode.PREMIUM },
    update: {},
    create: {
      code: PlanCode.PREMIUM,
      name: 'Nosso Universo Premium',
      description: 'Cartas ilimitadas com IA, cápsula do tempo para 1, 2 e 5 anos, galeria ampliada, música e temas exclusivos.',
      priceMonthlyCents: 1990,
      priceYearlyCents: 18900,
      maxPhotos: 2000,
      maxStorageMb: 5120,
      maxAiLettersMonth: 200,
      allowAi: true,
      allowScheduledLetters: true,
      allowCustomThemes: true,
      allowMusic: true,
      allowFullTimeline: true,
      isActive: true,
    },
  });

  // 3. Administrador da plataforma
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@nossocantinho.com.br';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@NossoCantinho2026';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'Administrador Nosso Cantinho',
      email: adminEmail,
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      lgpdConsentAt: new Date(),
    },
  });

  // 4. Casal demonstração (Ana & Pedro)
  const existingCouple = await prisma.couple.findUnique({ where: { slug: 'ana-e-pedro' } });
  if (!existingCouple) {
    const couple = await prisma.couple.create({
      data: {
        slug: 'ana-e-pedro',
        inviteCode: 'AMOR2025',
        partner1Name: 'Ana Clara',
        partner2Name: 'Pedro Henrique',
        partner1Nickname: 'Aninha',
        partner2Nickname: 'Peu',
        relationshipStartDate: new Date('2023-06-12T19:30:00.000Z'),
        storyDescription:
          'Nos conhecemos em uma tarde chuvosa de café e livros trocados. Desde então, cada dia ao seu lado virou meu capítulo favorito.',
        romanticQuote: 'Em qualquer lugar do mundo, meu lar sempre será o seu abraço.',
        themePreset: 'rosa-classico',
        primaryColor: '#be123c',
        secondaryColor: '#fdf2f8',
        accentColor: '#9333ea',
        defaultLetterStyle: 'classic-parchment',
        homeLayout: 'romantic-hero',
        isPublicPreview: true,
      },
    });

    await prisma.subscription.create({
      data: {
        coupleId: couple.id,
        planId: premiumPlan.id,
        status: 'ACTIVE',
        provider: 'ADMIN_GRANT',
        billingCycle: 'yearly',
      },
    });

    const userPassHash = await bcrypt.hash('Amor@2026', 12);
    const ana = await prisma.user.create({
      data: {
        name: 'Ana Clara',
        email: 'ana@nossocantinho.com.br',
        passwordHash: userPassHash,
        role: UserRole.USER,
        coupleId: couple.id,
        partnerSlot: 1,
        lgpdConsentAt: new Date(),
      },
    });

    const pedro = await prisma.user.create({
      data: {
        name: 'Pedro Henrique',
        email: 'pedro@nossocantinho.com.br',
        passwordHash: userPassHash,
        role: UserRole.USER,
        coupleId: couple.id,
        partnerSlot: 2,
        lgpdConsentAt: new Date(),
      },
    });

    // Cartas iniciais
    await prisma.letter.createMany({
      data: [
        {
          coupleId: couple.id,
          authorId: pedro.id,
          title: 'Para lembrar do nosso primeiro café',
          content:
            'Aninha,\n\nAinda me lembro do som da chuva lá fora enquanto você falava sobre seus livros favoritos e o mundo inteiro parecia desacelerar. Desde aquele dia, descobri que felicidade tem o som da sua risada e o conforto da sua mão na minha.\n\nObrigado por transformar dias comuns em memórias que quero guardar para toda a vida.\n\nCom todo meu amor,\nPedro',
          category: 'Declaração de amor',
          paperStyle: 'classic-parchment',
          status: LetterStatus.PUBLISHED,
          isFavorite: true,
          surpriseType: SurpriseType.NONE,
        },
        {
          coupleId: couple.id,
          authorId: ana.id,
          title: 'Abra quando a saudade apertar',
          content:
            'Meu amor,\n\nSe você abriu este envelope porque a distância ou a correria do dia fez a saudade pesar, respira fundo e lembra: em algum lugar agora, estou pensando exatamente em você e contando os minutos para o nosso próximo abraço.\n\nTe amo em cada detalhe.',
          category: 'Saudade',
          paperStyle: 'rose-petal',
          status: LetterStatus.PUBLISHED,
          isFavorite: true,
          surpriseType: SurpriseType.OPEN_WHEN_MISS,
          surprisePrompt: 'Quando sentir saudade',
        },
        {
          coupleId: couple.id,
          authorId: pedro.id,
          title: 'Nossa cápsula para daqui a 2 anos',
          content:
            'Para nós dois do futuro: espero que continuemos rindo das mesmas bobeiras na cozinha e planejando viagens de última hora. Nunca se esqueçam do quanto nos escolhemos hoje.',
          category: 'Cartas para o futuro',
          paperStyle: 'wax-seal',
          status: LetterStatus.SCHEDULED,
          unlockAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365 * 2),
          surpriseType: SurpriseType.TIME_CAPSULE,
          surprisePrompt: 'Abrir em 2 anos',
        },
      ],
    });

    // Datas importantes
    await prisma.importantDate.createMany({
      data: [
        {
          coupleId: couple.id,
          title: 'Nosso Primeiro Encontro',
          dateType: 'Primeiro encontro',
          eventDate: new Date('2023-05-14T16:00:00.000Z'),
          isRecurring: true,
          notes: 'Cafeteria da esquina em dia de chuva.',
        },
        {
          coupleId: couple.id,
          title: 'Início do Namoro',
          dateType: 'Início do namoro',
          eventDate: new Date('2023-06-12T19:30:00.000Z'),
          isRecurring: true,
          notes: 'Dia dos Namorados mais especial de todos.',
        },
        {
          coupleId: couple.id,
          title: 'Primeira Viagem Juntos',
          dateType: 'Primeira viagem',
          eventDate: new Date('2024-01-20T09:00:00.000Z'),
          isRecurring: true,
          notes: 'Serra Gaúcha, chocolate quente e trilhas.',
        },
      ],
    });

    // Linha do tempo
    await prisma.timelineEvent.createMany({
      data: [
        {
          coupleId: couple.id,
          title: 'Nosso primeiro encontro',
          eventDate: new Date('2023-05-14T16:00:00.000Z'),
          description: 'Um café que era para durar quarenta minutos e se transformou em quatro horas de conversa sem fim.',
          shortMessage: 'O começo de tudo.',
        },
        {
          coupleId: couple.id,
          title: 'O pedido oficial de namoro',
          eventDate: new Date('2023-06-12T19:30:00.000Z'),
          description: 'Sob luzes quentes e corações acelerados, dissemos sim para a nossa história.',
          shortMessage: '12 de Junho — nosso dia.',
        },
        {
          coupleId: couple.id,
          title: 'Nossa primeira viagem para a serra',
          eventDate: new Date('2024-01-20T09:00:00.000Z'),
          description: 'Descobrimos que viajar juntos torna qualquer destino pequeno perto da nossa companhia.',
          shortMessage: 'Muitas memórias na mala.',
        },
      ],
    });

    await prisma.album.create({
      data: {
        coupleId: couple.id,
        title: 'Nossas Viagens & Cafés',
        description: 'Pequenos instantes guardados com carinho.',
      },
    });

    await prisma.systemLog.create({
      data: {
        level: 'INFO',
        category: 'SEED',
        message: 'Banco inicializado com planos, administrador e casal demo (ana-e-pedro).',
        coupleId: couple.id,
      },
    });

    void freePlan;
  }

  console.log('Seed concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
