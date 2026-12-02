# GitHub environments and deployment

GitHub is the intended source of truth for First Spark's keys and configuration. Vercel holds the encrypted runtime copies needed by deployed functions. Changing a GitHub secret takes effect after running the deployment workflow; it does not alter an already deployed function.

## Initial setup

The [repository environments](https://github.com/jenschristianschroder/First-Spark/settings/environments) `preview` and `production` are configured and restricted to `main`. The workflow itself also refuses other branches. Production requires approval from `jenschristianschroder`, and administrator bypass is disabled. Self-review remains allowed so the owner can approve a manually started workflow. These account settings are configured in GitHub; committing the workflow does not establish the protection rules.

Both environments inherit repository Actions secrets. The existing repository `OPENAI_API_KEY` and `VERCEL_TOKEN` do not need to be copied into each environment. Use environment **secrets** to override a shared value or to keep preview and production credentials separate. Keys and connection strings must never be ordinary GitHub variables.

| Secret | Required now? | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Funded OpenAI project key for direct server world-management requests |
| `VERCEL_TOKEN` | Yes | Deployment token scoped to the `jcschrod` team; the workflow uses it to sync runtime values, deploy, check health, and release |
| `DATABASE_URL` | When moving database configuration to GitHub | Pooled Neon URL for that environment's branch |
| `NEON_AUTH_COOKIE_SECRET` | When moving session configuration to GitHub | Existing cookie secret, or a new random value of at least 32 characters; changing it signs out existing sessions |
| `DATABASE_URL_UNPOOLED` | Only for workflow migrations | Direct URL for the same Neon branch; never copied into Vercel runtime configuration |

Create your deployment token in [Vercel account tokens](https://vercel.com/account/settings/tokens) and your OpenAI key in [OpenAI project API keys](https://platform.openai.com/api-keys). Save them directly in GitHub. Use separate OpenAI project keys for preview and production when possible. A token for this assistant's connector cannot be substituted for a GitHub Actions credential.

Add these environment **variables** when moving the existing non-secret configuration:

| Variable | Value |
| --- | --- |
| `NEON_AUTH_BASE_URL` | The corresponding Neon branch's Auth base URL |
| `FIRST_SPARK_ADMIN_EMAILS` | Comma-separated verified administrator emails |
| `VERCEL_ORG_ID` | Optional override; defaults to `team_gBCDChvyZo6DXkZ7mikU8qTX` |
| `VERCEL_PROJECT_ID` | Optional override; defaults to `prj_DDH9GQQDBmltuLskF4kU1daN9Af6` |

Production uses Neon branch `br-sparkling-moon-bhny5oxv`. Preview uses `br-long-surf-bhanba3f` in project `floral-sea-06978551`. Do not use production database credentials for preview. Existing runtime configuration stays in Vercel until corresponding nonempty GitHub values are supplied. Blank or missing optional GitHub settings do not erase working Vercel values. After migration, make subsequent changes in GitHub and deploy to sync them.

## Deploy

Open [Actions → Deploy First Spark](https://github.com/jenschristianschroder/First-Spark/actions/workflows/deploy.yml), select **Run workflow**, keep branch `main`, and choose `preview` or `production`. Start with preview. Enable **migrate** only for reviewed migrations, with `DATABASE_URL_UNPOOLED` supplied. The current two migrations have already been applied on both branches.

The workflow runs TypeScript and tests without deployment credentials, then uses the chosen GitHub environment. It synchronizes supplied runtime values through the Vercel API, builds with the pinned Vercel CLI, uploads the prebuilt output, and checks database health. Production is staged without assigning domains, and is promoted through the team API only after that check succeeds. Production domain assignment is confirmed before the workflow reports success. Preview is assigned through the team API to the stable [preview URL](https://first-spark-preview-jcschrod.vercel.app), whose origin is trusted by the preview Neon Auth branch. Use that stable URL for sign-in; individual build URLs may not be trusted origins.

Workflows are manually dispatched; no secret-bearing pull-request jobs or automatic deployments are enabled. No Vercel GitHub integration is required. Actions and the CLI are pinned. Credentials are passed through process environments or HTTPS bodies, never command arguments; response bodies containing secrets are not logged. The Vercel token is limited to authenticated steps and is removed from the build process. Temporary deployment files are removed and never uploaded as Actions artifacts.

Deleting a GitHub secret does not remove an existing Vercel copy. Rotate it by setting a replacement and deploying. Explicit removal requires removing the runtime copy too. Keep deployment protection enabled.

## Current verification boundary

The workflow scripts have local tests for environment scoping, required inputs, secret exclusion, URL validation, token isolation, and promotion only after healthy staging. Both [preview workflow #4](https://github.com/jenschristianschroder/First-Spark/actions/runs/46852327391) and [production workflow #5](https://github.com/jenschristianschroder/First-Spark/actions/runs/46852962503) completed successfully on 2026-12-02. Production waited for the owner's approval, then synchronized the GitHub secret, built, passed database health, and promoted commit `0d9904582530b3b97abcc7072c37b3802442844d` to the production domains. Follow-up production checks returned database status `ready` and HTTP 401 for unauthenticated game and world-AI requests. Vercel Authentication remains enabled for every deployment, and `OPENAI_API_KEY` is configured as sensitive in both production and preview.

Live generation was verified in preview: a real `gpt-6-luna` evaluation inspected a 100-agent world and committed a no-change audit plus one server turn. Production has the same application code and GitHub-supplied OpenAI credential; a paid generation was not repeated against production. This does not establish the full fresh-AI speed benchmark.
