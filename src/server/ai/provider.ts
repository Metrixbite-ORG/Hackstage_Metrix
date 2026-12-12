import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { z } from "zod";
import { env } from "@/lib/env";

/** Provider-agnostic structured generation. Business logic never touches a vendor SDK directly. */
export interface AIProvider {
  readonly name: "anthropic" | "openai";
  readonly model: string;
  generateObject<T>(opts: GenerateObjectOptions<T>): Promise<T>;
}

export type GenerateObjectOptions<T> = {
  schema: z.ZodType<T>;
  schemaName: string;
  system: string;
  prompt: string;
  maxTokens?: number;
  /** Optional base64 images (jpeg/png/webp) for multimodal-capable models. */
  images?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }[];
};

const DEFAULT_MODELS = {
  anthropic: "claude-sonnet-5-5",
  openai: "gpt-6-luna",
} as const;

function jsonSchemaFor(schema: z.ZodType) {
  const js = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

class AnthropicProvider implements AIProvider {
  readonly name = "anthropic" as const;
  private client: Anthropic;
  constructor(
    apiKey: string,
    readonly model: string,
  ) {
    this.client = new Anthropic({ apiKey, timeout: env.AI_TIMEOUT_MS, maxRetries: 1 });
  }

  async generateObject<T>({ schema, schemaName, system, prompt, maxTokens = 1500, images }: GenerateObjectOptions<T>): Promise<T> {
    // Forced tool use yields a JSON object matching the schema.
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens,
      system,
      tools: [
        {
          name: schemaName,
          description: "Returnează rezultatul structurat.",
          input_schema: jsonSchemaFor(schema) as Anthropic.Tool.InputSchema,
        },
      ],
      tool_choice: { type: "tool", name: schemaName },
      messages: [
        {
          role: "user",
          content: [
            ...(images ?? []).map((img) => ({
              type: "image" as const,
              source: { type: "base64" as const, media_type: img.mediaType, data: img.data },
            })),
            { type: "text" as const, text: prompt },
          ],
        },
      ],
    });
    const block = response.content.find((b) => b.type === "tool_use");
    if (!block || block.type !== "tool_use") throw new Error("AI response missing structured output");
    return schema.parse(block.input);
  }
}

class OpenAIProvider implements AIProvider {
  readonly name = "openai" as const;
  private client: OpenAI;
  constructor(
    apiKey: string,
    readonly model: string,
  ) {
    this.client = new OpenAI({ apiKey, timeout: env.AI_TIMEOUT_MS, maxRetries: 1 });
  }

  async generateObject<T>({ schema, schemaName, system, prompt, maxTokens = 1500, images }: GenerateObjectOptions<T>): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_completion_tokens: maxTokens * 3, // reasoning models spend tokens before answering
      response_format: {
        type: "json_schema",
        json_schema: { name: schemaName, schema: jsonSchemaFor(schema), strict: false },
      },
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            ...(images ?? []).map((img) => ({
              type: "image_url" as const,
              image_url: { url: `data:${img.mediaType};base64,${img.data}` },
            })),
            { type: "text" as const, text: prompt },
          ],
        },
      ],
    });
    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error("AI response empty");
    return schema.parse(JSON.parse(text));
  }
}

let cached: AIProvider | null | undefined;

/** Returns the configured provider, or null when AI is disabled / not configured. */
export function getAIProvider(): AIProvider | null {
  if (cached !== undefined) return cached;
  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    cached = new AnthropicProvider(env.ANTHROPIC_API_KEY, env.AI_MODEL || DEFAULT_MODELS.anthropic);
  } else if (env.AI_PROVIDER === "openai" && env.OPENAI_API_KEY) {
    cached = new OpenAIProvider(env.OPENAI_API_KEY, env.AI_MODEL || DEFAULT_MODELS.openai);
  } else {
    cached = null;
  }
  return cached;
}

export function isAIConfigured() {
  return getAIProvider() !== null;
}
