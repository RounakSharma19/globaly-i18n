/** Provider contract for optional AI-assisted translation. */
export interface AITranslationProvider {
  translate(text: string, sourceLanguage: string, targetLanguage: string, context?: string): Promise<string>;
}
export interface OpenAICompatibleProviderOptions {
  apiKey: string;
  model: string;
  endpoint?: string;
  fetcher?: typeof fetch;
  systemPrompt?: string;
}
/**
 * Creates an OpenAI Chat Completions-compatible translator.
 * No network requests are made until translate() is explicitly called.
 */
export function createOpenAICompatibleProvider(options: OpenAICompatibleProviderOptions): AITranslationProvider {
  if (!options.apiKey.trim()) throw new TypeError("apiKey is required");
  if (!options.model.trim()) throw new TypeError("model is required");
  const fetcher = options.fetcher ?? globalThis.fetch;
  if (!fetcher) throw new Error("Fetch is not available; provide a fetcher option");
  const endpoint = (options.endpoint ?? "https://api.openai.com/v1/chat/completions").replace(/\/$/, "");
  return {
    async translate(text, sourceLanguage, targetLanguage, context) {
      const response = await fetcher(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${options.apiKey}` },
        body: JSON.stringify({
          model: options.model,
          temperature: 0,
          messages: [
            { role: "system", content: options.systemPrompt ?? "You are a professional localization translator. Preserve placeholders, markup, formatting, and meaning. Return only the translated text." },
            { role: "user", content: `Translate from ${sourceLanguage} to ${targetLanguage}. ${context ? `Context: ${context}. ` : ""}Preserve all placeholders exactly.\n\n${text}` }
          ]
        })
      });
      if (!response.ok) throw new Error(`Translation provider request failed: HTTP ${response.status}`);
      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const result = data.choices?.[0]?.message?.content?.trim();
      if (!result) throw new Error("Translation provider returned an empty response");
      return result;
    }
  };
}
