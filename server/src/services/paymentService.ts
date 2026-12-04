import crypto from 'node:crypto';

export interface PixCheckoutPayload {
  provider: 'PIX' | 'MERCADOPAGO';
  externalId: string;
  amountCents: number;
  pixCopyPaste: string;
  checkoutUrl?: string;
  expiresAt: string;
  sandboxMode: boolean;
}

function formatEmvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function computeCrc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixCopyPasteCode(params: {
  amountCents: number;
  txId: string;
  description: string;
}): string {
  const pixKey = process.env.PIX_KEY || 'contato@nossocantinho.com.br';
  const merchantName = (process.env.PIX_MERCHANT_NAME || 'NOSSO CANTINHO').slice(0, 25);
  const merchantCity = (process.env.PIX_MERCHANT_CITY || 'SAO PAULO').slice(0, 15);
  const amountStr = (params.amountCents / 100).toFixed(2);

  const merchantAccountInfo =
    formatEmvField('00', 'br.gov.bcb.pix') +
    formatEmvField('01', pixKey) +
    formatEmvField('02', params.description.slice(0, 40));

  const additionalData = formatEmvField('05', params.txId.slice(0, 25));

  const withoutCrc =
    formatEmvField('00', '01') +
    formatEmvField('26', merchantAccountInfo) +
    formatEmvField('52', '0000') +
    formatEmvField('53', '986') +
    formatEmvField('54', amountStr) +
    formatEmvField('58', 'BR') +
    formatEmvField('59', merchantName) +
    formatEmvField('60', merchantCity) +
    formatEmvField('62', additionalData) +
    '6304';

  return `${withoutCrc}${computeCrc16(withoutCrc)}`;
}

export async function createCheckoutSession(params: {
  coupleId: string;
  planName: string;
  amountCents: number;
  provider: 'PIX' | 'MERCADOPAGO';
  payerEmail: string;
}): Promise<PixCheckoutPayload> {
  const txId = `NC${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  // Integração real com Mercado Pago quando MERCADOPAGO_ACCESS_TOKEN estiver configurado
  if (params.provider === 'MERCADOPAGO' && process.env.MERCADOPAGO_ACCESS_TOKEN) {
    try {
      const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [
            {
              title: `Nosso Cantinho — ${params.planName}`,
              quantity: 1,
              currency_id: 'BRL',
              unit_price: Number((params.amountCents / 100).toFixed(2)),
            },
          ],
          payer: { email: params.payerEmail },
          external_reference: `${params.coupleId}:${txId}`,
          back_urls: {
            success: `${process.env.APP_URL || 'http://localhost:5173'}/configuracoes?pagamento=sucesso`,
            pending: `${process.env.APP_URL || 'http://localhost:5173'}/configuracoes?pagamento=pendente`,
            failure: `${process.env.APP_URL || 'http://localhost:5173'}/configuracoes?pagamento=erro`,
          },
          auto_return: 'approved',
        }),
      });

      if (response.ok) {
        const mpData = (await response.json()) as { id: string; init_point?: string };
        return {
          provider: 'MERCADOPAGO',
          externalId: mpData.id || txId,
          amountCents: params.amountCents,
          pixCopyPaste: buildPixCopyPasteCode({
            amountCents: params.amountCents,
            txId,
            description: params.planName,
          }),
          checkoutUrl: mpData.init_point,
          expiresAt,
          sandboxMode: false,
        };
      }
    } catch (err) {
      console.warn('[PaymentService] Fallback para sandbox Mercado Pago:', err);
    }
  }

  return {
    provider: params.provider,
    externalId: txId,
    amountCents: params.amountCents,
    pixCopyPaste: buildPixCopyPasteCode({
      amountCents: params.amountCents,
      txId,
      description: `Nosso Cantinho ${params.planName}`,
    }),
    expiresAt,
    sandboxMode: true,
  };
}
