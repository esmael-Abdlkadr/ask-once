import { Logger } from '@nestjs/common';
import { z, type ZodType } from 'zod';

export type LanguageModel = {
  ask<Output>(instructions: string, input: string, answer: ZodType<Output>): Promise<Output | null>;
};

export const LANGUAGE_MODEL = Symbol('LANGUAGE_MODEL');

const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const modelName = 'gemini-3.5-flash-lite';
const timeLimitMs = 8_000;

const interactionSchema = z.object({
  steps: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ text: z.string().default('') })).default([]),
    }),
  ),
});

export class Gemini implements LanguageModel {
  private readonly logger = new Logger(Gemini.name);

  constructor(private readonly apiKey: string) {}

  async ask<Output>(
    instructions: string,
    input: string,
    answer: ZodType<Output>,
  ): Promise<Output | null> {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(timeLimitMs),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
        body: JSON.stringify({
          model: modelName,
          store: false,
          system_instruction: instructions,
          input,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: z.toJSONSchema(answer),
          },
        }),
      });
      if (!response.ok) {
        this.logger.warn(`The model answered with status ${response.status}`);
        return null;
      }
      return answer.parse(JSON.parse(textOf(await response.json())));
    } catch (error) {
      this.logger.warn(
        `The model did not help: ${error instanceof Error ? error.name : 'unknown'}`,
      );
      return null;
    }
  }
}

function textOf(body: unknown): string {
  return interactionSchema
    .parse(body)
    .steps.filter(({ type }) => type === 'model_output')
    .flatMap(({ content }) => content.map(({ text }) => text))
    .join('');
}
