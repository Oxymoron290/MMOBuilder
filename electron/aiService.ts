import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

interface ItemDefinition {
  id: string;
  atlas: string;
  frameIndex: number;
  type: string;
  tier: string;
  weight: string;
  name: string;
  race: string;
  iclass: string;
  cost: string;
  damage1: string;
  damage2: string;
  defence1: string;
  defence2: string;
  agil_req: string;
  str_req: string;
  dex_req: string;
  int_req: string;
  wis_req: string;
  con_req: string;
  cha_req: string;
  lvl_req: string;
  socket_count: string;
}

export interface AIConfig {
  provider: 'openai' | 'anthropic';
  apiKey: string;
  model: string;
}

export interface AnalyzeFrameRequest {
  frameImageBase64: string;
  frameIndex: number;
  projectId: string;
  collectionName: string;
  category: string;
  existingItems: ItemDefinition[];
  currentFields: Partial<ItemDefinition>;
}

const SYSTEM_PROMPT = `You are an RPG game item analyst. You are given a sprite image of a game item (weapon, armor, or enemy) from a sprite map used in an MMO RPG.

Your job is to analyze the visual appearance of the item and suggest appropriate RPG attributes for it. Consider:
- Visual complexity, ornamentation, and material quality to judge power level and cost
- Compare relative to other items already defined in the same collection to ensure balanced progression
- More ornate/glowing/rare-looking items should have higher requirements and cost
- Simple/basic items should have lower requirements

Return a JSON object with these exact fields:
{
  "id": "snake_case_descriptive_name",
  "type": "item subtype (weapons: free text e.g. sword, axe; armor: helmet|body armor|gloves|boots)",
  "tier": "common|uncommon|rare|epic|legendary|mythic|special",
  "weight": "heavy|light|none (armor only, omit for weapons)",
  "name": "Human Readable Name",
  "race": "any|human|elf|dwarf|orc (or empty if not race-specific)",
  "iclass": "warrior|mage|rogue|ranger|cleric|any (or empty)",
  "cost": "integer as string (gold cost)",
  "damage1": "integer as string (only for weapons, otherwise empty)",
  "damage2": "integer as string (only for weapons, otherwise empty)",
  "defence1": "integer as string (only for armor, otherwise empty)",
  "defence2": "integer as string (only for armor, otherwise empty)",
  "agil_req": "integer as string or empty",
  "str_req": "integer as string or empty",
  "dex_req": "integer as string or empty",
  "int_req": "integer as string or empty",
  "wis_req": "integer as string or empty",
  "con_req": "integer as string or empty",
  "cha_req": "integer as string or empty",
  "lvl_req": "integer as string or empty",
  "socket_count": "integer as string (0-3)"
}

IMPORTANT: Return ONLY the raw JSON object, no markdown, no explanation.`;

function buildUserPrompt(req: AnalyzeFrameRequest): string {
  let prompt = `Analyze this sprite frame (index ${req.frameIndex}) from the "${req.collectionName}" collection (project: "${req.projectId}"). Category: ${req.category}.`;

  if (req.existingItems.length > 0) {
    prompt += `\n\nOther items already defined in this collection for relative comparison:\n`;
    const summary = req.existingItems.slice(0, 20).map((item) =>
      `- Frame #${item.frameIndex}: "${item.name}" (type: ${item.type || 'unset'}, cost: ${item.cost || 'unset'}, lvl_req: ${item.lvl_req || 'unset'})`
    ).join('\n');
    prompt += summary;
  }

  // Include any properties the user has already filled in
  const filledFields = Object.entries(req.currentFields)
    .filter(([k, v]) => v && k !== 'atlas' && k !== 'frameIndex')
    .map(([k, v]) => `${k}: "${v}"`);
  if (filledFields.length > 0) {
    prompt += `\n\nThe user has already filled in these properties for this frame (keep these values unless they seem incorrect):\n${filledFields.join(', ')}`;
  }

  prompt += '\n\nAnalyze the visual appearance and suggest appropriate attributes.';
  return prompt;
}

function extractJson(text: string): any {
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {}

  // Try extracting from markdown code block
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch {}
  }

  // Try finding first { ... } block
  const braceMatch = text.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    try {
      return JSON.parse(braceMatch[0]);
    } catch {}
  }

  throw new Error('AI did not return valid JSON. Response: ' + text.slice(0, 200));
}

async function analyzeWithOpenAI(config: AIConfig, req: AnalyzeFrameRequest): Promise<Partial<ItemDefinition>> {
  const client = new OpenAI({ apiKey: config.apiKey });

  const response = await client.chat.completions.create({
    model: config.model || 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: buildUserPrompt(req) },
          {
            type: 'image_url',
            image_url: { url: `data:image/png;base64,${req.frameImageBase64}`, detail: 'low' },
          },
        ],
      },
    ],
    max_tokens: 500,
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content?.trim() || '{}';
  return extractJson(text);
}

async function analyzeWithAnthropic(config: AIConfig, req: AnalyzeFrameRequest): Promise<Partial<ItemDefinition>> {
  const client = new Anthropic({ apiKey: config.apiKey });

  const response = await client.messages.create({
    model: config.model || 'claude-sonnet-4-20250514',
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/png', data: req.frameImageBase64 },
          },
          { type: 'text', text: buildUserPrompt(req) },
        ],
      },
    ],
  });

  const textBlock = response.content.find((b: any) => b.type === 'text');
  const text = textBlock && 'text' in textBlock ? (textBlock as any).text.trim() : '{}';
  return extractJson(text);
}

export async function analyzeFrame(config: AIConfig, req: AnalyzeFrameRequest): Promise<Partial<ItemDefinition>> {
  if (!config.apiKey) throw new Error('AI API key not configured');

  if (config.provider === 'anthropic') {
    return analyzeWithAnthropic(config, req);
  }
  return analyzeWithOpenAI(config, req);
}
