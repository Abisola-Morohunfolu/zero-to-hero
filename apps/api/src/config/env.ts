function readList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function readOptionalEnv(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();

    if (value) {
      return value;
    }
  }

  return undefined;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  allowedOrigins: readList(process.env.CORS_ORIGIN),
  supabaseUrl: readOptionalEnv("SUPABASE_URL"),
  supabasePublicKey: readOptionalEnv("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY"),
  supabaseSecretKey: readOptionalEnv("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"),
  databaseUrl: readOptionalEnv("DATABASE_URL"),
  databaseSslMode: readOptionalEnv("DATABASE_SSL_MODE") ?? "require",
};
