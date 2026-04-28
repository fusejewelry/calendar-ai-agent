export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  tokenEncryptionKeyBase64: string;
  openAiApiKey: string;
  openAiEventModel: string;
  googleSharedCalendarName: string;
  dailyDigestTimezone: string;
}

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    port: Number(process.env.PORT ?? "3000"),
    databaseUrl: required("DATABASE_URL"),
    tokenEncryptionKeyBase64: required("TOKEN_ENCRYPTION_KEY_BASE64"),
    openAiApiKey: required("OPENAI_API_KEY"),
    openAiEventModel: process.env.OPENAI_EVENT_MODEL ?? "gpt-4.1-mini",
    googleSharedCalendarName: process.env.GOOGLE_SHARED_CALENDAR_NAME ?? "Peenaz/Aasim Calendar",
    dailyDigestTimezone: process.env.DAILY_DIGEST_CRON_TZ ?? "America/Chicago"
  };
}
