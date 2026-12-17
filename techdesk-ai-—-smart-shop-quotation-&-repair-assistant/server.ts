import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { SHOP_CATALOG } from './src/data/catalog.ts';
import { computeCompatibilityAlerts } from './src/utils/parser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const catalogPromptSummary = SHOP_CATALOG.map(
  (item) => `- id: "${item.id}" | name: "${item.name}" | price_inr: ${item.unitPrice}`
).join('\n');

const SYSTEM_INSTRUCTION = `You are TechDesk AI, a smart quotation parser for an Indian computer & laptop repair and accessories shop.
Your job is to parse messy Hinglish or English customer inquiries into structured line items matched against the shop's built-in catalog.

Built-in Shop Catalog (prices in INR ₹):
${catalogPromptSummary}

Rules:
1. Match each requested product or repair service to the closest catalog item using its exact "catalogId", "name", and "unitPrice".
2. Extract accurate quantities from English or Hinglish numbers (e.g. "ek" = 1, "do" = 2, "teen" = 3, "char" = 4, "paanch" = 5). Default to 1 if omitted.
3. If a customer mentions a laptop running very slow ("slow chal raha hai") AND also explicitly mentions "general service", only add "service-cleaning" once (qty 1). If they only mention slow/heating/cleaning/service, add "service-cleaning" once.
4. If the customer asks for a custom item/service clearly not in the catalog, set catalogId to "custom", provide a clean item name, qty, and a realistic Indian shop price in INR.
5. Do not invent items the customer didn't ask for.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          catalogId: { type: 'string', description: 'Catalog id or "custom"' },
          name: { type: 'string', description: 'Line item display name' },
          qty: { type: 'integer', description: 'Quantity >= 1' },
          unitPrice: { type: 'number', description: 'Unit price in INR' },
        },
        required: ['catalogId', 'name', 'qty', 'unitPrice'],
      },
    },
  },
  required: ['items'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/parse-inquiry', async (req, res) => {
    const inquiry = typeof req.body?.inquiry === 'string' ? req.body.inquiry.trim() : '';
    if (!inquiry) {
      res.status(400).json({ error: 'Please enter a customer inquiry to parse.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured.',
        code: 'NO_API_KEY',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Customer inquiry: "${inquiry}"`,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Gemini returned an empty response.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        items?: Array<{
          catalogId?: string;
          name?: string;
          qty?: number;
          unitPrice?: number;
        }>;
      };

      const catalogById = new Map(SHOP_CATALOG.map((c) => [c.id, c]));
      const items = (parsed.items ?? [])
        .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
        .map((item, index) => {
          const catalogMatch = item.catalogId ? catalogById.get(item.catalogId) : undefined;
          const qty = Math.max(1, Math.round(Number(item.qty) || 1));
          const unitPrice = catalogMatch
            ? catalogMatch.unitPrice
            : Math.max(0, Math.round(Number(item.unitPrice) || 0));

          return {
            id: `${catalogMatch?.id ?? 'custom'}-${Date.now()}-${index}`,
            catalogId: catalogMatch ? catalogMatch.id : undefined,
            name: catalogMatch ? catalogMatch.name : item.name!.trim(),
            qty,
            unitPrice,
          };
        });

      const alerts = computeCompatibilityAlerts(inquiry, items);

      res.json({
        items,
        alerts,
        source: 'gemini',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to parse inquiry with Gemini API.';
      console.error('[api/parse-inquiry] Error:', message);
      res.status(502).json({
        error: message,
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/translate-ui', async (req, res) => {
    const targetLanguageName =
      typeof req.body?.targetLanguageName === 'string' ? req.body.targetLanguageName.trim() : '';
    const targetNativeName =
      typeof req.body?.targetNativeName === 'string' ? req.body.targetNativeName.trim() : '';
    const dictionary =
      req.body?.dictionary && typeof req.body.dictionary === 'object'
        ? (req.body.dictionary as Record<string, string>)
        : null;

    if (!targetLanguageName || !dictionary) {
      res.status(400).json({ error: 'targetLanguageName and dictionary are required.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured.',
        code: 'NO_API_KEY',
      });
      return;
    }

    const entries = Object.entries(dictionary).map(([key, value]) => ({ key, value }));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Translate these UI entries into ${targetLanguageName} (${targetNativeName || targetLanguageName}):\n${JSON.stringify(entries)}`,
        system_instruction: `You are a native localization expert for Indian computer & laptop repair shopkeepers.
Translate all "value" strings in the provided array of { "key", "value" } UI dictionary entries into natural, clear ${targetLanguageName} (${targetNativeName || targetLanguageName}).
CRITICAL RULES:
1. Return an array of objects with the exact same "key" strings and translated "value" strings.
2. Preserve ALL curly-brace placeholders verbatim: e.g. {count}, {quoteNumber}, {date}, {customer}, {amount}, {id}, {device}, {specs}, {cost}, {reason}, {on}, {total}, {language}. NEVER translate placeholder names.
3. NEVER translate numbers, ₹ currency symbols, percentages (18%), SKU/item codes, phone numbers, Job IDs (e.g. JOB-1042), brand names (TechDesk AI, WhatsApp, Instagram, Odoo, Google Merchant, Gemini AI), or hardware/tech model identifiers (HP, Dell, Lenovo, Core i5, NVMe, SATA, M.2, USB-C, USB 3.0, HDMI, Cat6, AC1200, 65W, DDR4, SSD, HDD, PDF, INR, GST).
4. Keep UI labels concise so buttons and navigation tabs stay clean and single-line.`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                key: { type: 'string' },
                value: { type: 'string' },
              },
              required: ['key', 'value'],
            },
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty translation response.' });
        return;
      }

      const translatedArray = JSON.parse(rawJson) as Array<{ key: string; value: string }>;
      const translatedDict: Record<string, string> = { ...dictionary };
      for (const entry of translatedArray) {
        if (
          entry &&
          typeof entry.key === 'string' &&
          typeof entry.value === 'string' &&
          Object.prototype.hasOwnProperty.call(dictionary, entry.key)
        ) {
          translatedDict[entry.key] = entry.value;
        }
      }

      res.json({ translations: translatedDict });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to translate UI with Gemini API.';
      console.error('[api/translate-ui] Error:', message);
      res.status(502).json({ error: message, code: 'UPSTREAM_ERROR' });
    }
  });

  app.post('/api/translate-text', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const targetLanguageName =
      typeof req.body?.targetLanguageName === 'string' ? req.body.targetLanguageName.trim() : '';
    const targetNativeName =
      typeof req.body?.targetNativeName === 'string' ? req.body.targetNativeName.trim() : '';

    if (!text || !targetLanguageName) {
      res.status(400).json({ error: 'text and targetLanguageName are required.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured.',
        code: 'NO_API_KEY',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Translate this customer inquiry into ${targetLanguageName} (${targetNativeName || targetLanguageName}):\n"${text}"`,
        system_instruction: `You translate incoming computer/laptop shop customer messages into ${targetLanguageName} (${targetNativeName || targetLanguageName}).
Preserve all numbers, ₹ prices, quantities, phone numbers, job/order IDs, customer names, and hardware model names/specs (HP, Dell, Lenovo, ThinkPad, Core i5, SSD, 512GB, 256GB, 65W, LAN, HDMI, USB 3.0, 64GB, 1TB) unchanged. Return only JSON with a "translatedText" string.`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translatedText: { type: 'string' },
            },
            required: ['translatedText'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty translation.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as { translatedText?: string };
      res.json({ translatedText: parsed.translatedText?.trim() || text });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to translate text with Gemini API.';
      console.error('[api/translate-text] Error:', message);
      res.status(502).json({ error: message, code: 'UPSTREAM_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TechDesk AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
