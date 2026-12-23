# Contributing

Bug reports, ideas and pull requests are welcome.

1. For a larger change, open an issue first so we can agree on the approach.
2. Fork the repository, create a branch and run the demo from the [README](README.md).
3. Keep the change focused. Add a test in `backend/test` when API behaviour changes.
4. Before you open the pull request, run:

   ```bash
   cd backend && npm test
   cd frontend && npm run lint && npm run build
   ```

Never commit `config.env`, `.env` or files from `backend/storage`.

The [known limits](docs/architecture.md#known-limits) are good places to start.
