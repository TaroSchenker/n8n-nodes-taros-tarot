# n8n-nodes-taros-tarot

Official n8n community node for [Taro's Tarot](https://tarostarot.com/) (`https://tarostarot.com/developers`).

Draw deterministic daily tarot cards, pull random cards from the complete 78-card Rider-Waite-Smith deck, or look up upright and reversed card meanings inside any n8n workflow—with **zero credentials required** and **zero runtime dependencies**.

## Operations

1. **Get Daily Card**
   - `GET https://tarostarot.com/api/v1/daily-card?date=<optional>&allowReversed=<bool>`
   - Returns the deterministic daily card for a UTC `YYYY-MM-DD` date (defaults to today in UTC).
2. **Draw Random Card**
   - `GET https://tarostarot.com/api/v1/daily-card?mode=random&allowReversed=<bool>`
   - Draws a random card from all 78 cards with optional reversed orientation.
3. **Look Up Card Meaning**
   - `GET https://tarostarot.com/api/v1/cards/<slug>`
   - Looks up full upright/reversed meanings, keywords, card image URL, and canonical guide link by slug (e.g., `the-fool`, `ace-of-cups`).

## Local Build & Verification

```bash
npm install
npm run build
npm test
```

## Publishing to npm with Provenance

1. Create a public GitHub repository (for example, `knownbyone/n8n-nodes-taros-tarot`) containing the files in this directory.
2. Add an npm Automation Token as the repository secret `NPM_TOKEN`.
3. Tag and push `v1.0.0` (or trigger `.github/workflows/publish.yml` via `workflow_dispatch`):
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
   The workflow runs `npm publish --provenance --access public` with `id-token: write`.

## Submitting for n8n Verified Community Node Review

1. Open [https://creators.n8n.io/nodes](https://creators.n8n.io/nodes) and sign in with the creator account.
2. Click **Submit a community node** and enter package name `n8n-nodes-taros-tarot`.
3. Confirm the package checks:
   - `"dependencies": {}` (uses `this.helpers.httpRequest` only — no runtime dependencies).
   - `"license": "MIT"`.
   - `"homepage": "https://tarostarot.com/developers"`.
   - Published on npm with provenance attestation.
   - `usableAsTool: true` enabled for AI Agent workflows.
4. Submit for verification. Once approved, the node appears in n8n Cloud & self-hosted search and on `https://n8n.io/integrations/taros-tarot/`.

## Resources

- [Taro's Tarot API & Developer Docs](https://tarostarot.com/developers)
- [78-Card Tarot Meanings Library](https://tarostarot.com/tarot-card-meanings)
- [Taro's Tarot](https://tarostarot.com/)
