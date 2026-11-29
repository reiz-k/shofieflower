import crypto from 'crypto';

export function generateDokuDigest(jsonBody: string): string {
  const hash = crypto.createHash('sha256').update(jsonBody, 'utf8').digest('base64');
  return hash;
}

export function generateDokuSignature(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  digest?: string;
  secretKey: string;
}): string {
  const { clientId, requestId, requestTimestamp, requestTarget, digest, secretKey } = params;

  const lines = [
    `Client-Id:${clientId}`,
    `Request-Id:${requestId}`,
    `Request-Timestamp:${requestTimestamp}`,
    `Request-Target:${requestTarget}`,
  ];

  if (digest) {
    lines.push(`Digest:${digest}`);
  }

  const rawSignature = lines.join('\n');
  const hmac = crypto
    .createHmac('sha256', secretKey)
    .update(rawSignature, 'utf8')
    .digest('base64');

  return `HMACSHA256=${hmac}`;
}

export function verifyDokuWebhookSignature(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  rawBody: string;
  incomingSignature: string;
  secretKey: string;
}): boolean {
  const digest = generateDokuDigest(params.rawBody);
  const expectedSignature = generateDokuSignature({
    clientId: params.clientId,
    requestId: params.requestId,
    requestTimestamp: params.requestTimestamp,
    requestTarget: params.requestTarget,
    digest,
    secretKey: params.secretKey,
  });

  const a = Buffer.from(expectedSignature);
  const b = Buffer.from(params.incomingSignature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}