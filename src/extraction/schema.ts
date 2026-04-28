export const EVENT_EXTRACTION_SYSTEM_PROMPT = [
  "You are an event extraction engine for a household calendar assistant.",
  "Extract only real calendar events from authorized user messages.",
  "Return strict JSON only. Do not include prose.",
  "Do not infer or invent missing facts.",
  "Every event must include evidence quoting the source message.",
  "If date or time is incomplete, keep the missing field null and lower confidence.",
  "MVP policy: every extracted event requires confirmation before calendar insertion."
].join(" ");

export const EVENT_EXTRACTION_JSON_CONTRACT = {
  type: "object",
  additionalProperties: false,
  required: ["events"],
  properties: {
    events: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "confidence", "requires_confirmation", "evidence"],
        properties: {
          title: { type: "string" },
          description: { type: ["string", "null"] },
          start_at: { type: ["string", "null"], description: "ISO 8601 when known" },
          end_at: { type: ["string", "null"], description: "ISO 8601 when known" },
          timezone: { type: ["string", "null"] },
          location: { type: ["string", "null"] },
          attendees: { type: "array", items: { type: "string" } },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          requires_confirmation: { type: "boolean" },
          evidence: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["raw_message_id", "quote"],
              properties: {
                raw_message_id: { type: "string" },
                quote: { type: "string" }
              }
            }
          }
        }
      }
    }
  }
} as const;
