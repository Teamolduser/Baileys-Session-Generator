# 📖 Baileys Session Generator — Documentation

Official docs for the [Baileys Session Generator](https://github.com/Teamolduser/Baileys-Session-Generator) — link a WhatsApp account with a QR code or pairing code and get a Session ID.

> Start with the [README](https://github.com/Teamolduser/Baileys-Session-Generator#readme) for quick start and API reference.

## Guides

| Doc                                               | What it covers                                                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [Auth Systems Usage Guide](AUTH-SYSTEMS-GUIDE.md) | Pick an Auth System in the web UI → generate a Session ID → read it in your bot (every adapter, copy-paste snippets) |
| [Auth-State Adapters Index](AUTH-STATES.md)       | All khichdi adapters, shared usage pattern, argument shapes, migration guide                                         |
| [Deploy Guide](DEPLOY.md)                         | Railway, Render, Koyeb, Heroku, Fly.io, Dokku/Coolify — step-by-step                                                 |
| [Vercel Deploy](VERCEL.md)                        | Vercel container-mode setup                                                                                          |
| [Hugging Face Spaces](HUGGINGFACE.md)             | Docker Space setup + free-tier limits                                                                                |
| [Termux (Android)](TERMUX.md)                     | Run the server on your phone                                                                                         |

## Adapter setup guides

Account creation, database setup, and where to get the URL/credentials for every provider:

| Provider                                   | Doc                                                    | Provider      | Doc                                                        |
| ------------------------------------------ | ------------------------------------------------------ | ------------- | ---------------------------------------------------------- |
| PostgreSQL                                 | [usePostgresAuthState.md](usePostgresAuthState.md)     | MongoDB       | [useMongoAuthState.md](useMongoAuthState.md)               |
| MySQL / MariaDB                            | [useMySQLAuthState.md](useMySQLAuthState.md)           | Redis         | [useRedisAuthState.md](useRedisAuthState.md)               |
| SQLite                                     | [useSQLiteAuthState.md](useSQLiteAuthState.md)         | AWS S3        | [useS3AuthState.md](useS3AuthState.md)                     |
| Turso / libSQL                             | [useTursoAuthState.md](useTursoAuthState.md)           | Cloudflare R2 | [useR2AuthState.md](useR2AuthState.md)                     |
| Cloudflare D1                              | [useD1AuthState.md](useD1AuthState.md)                 | AWS DynamoDB  | [useDynamoDBAuthState.md](useDynamoDBAuthState.md)         |
| Firebase (RTDB / Firestore / Data Connect) | [useFirebaseAuthState.md](useFirebaseAuthState.md)     | NeDB          | [useNedbAuthState.md](useNedbAuthState.md)                 |
| NekoDB                                     | [useNekoDBAuth.md](useNekoDBAuth.md)                   | Local folder  | [useMultiFileAuthState.md](useMultiFileAuthState.md)       |
| Single JSON file                           | [useSingleFileAuthState.md](useSingleFileAuthState.md) | cache-manager | [useCacheManagerAuthState.md](useCacheManagerAuthState.md) |
