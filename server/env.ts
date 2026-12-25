// Loads settings from a `.env` file in the project folder, if there is one.
// This replaces Replit's "Secrets" panel. Nothing breaks when the file is missing.
try {
  process.loadEnvFile();
} catch {
  // No .env file: use the settings already in the environment.
}

export {};
