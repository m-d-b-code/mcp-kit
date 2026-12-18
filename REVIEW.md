# Revue

Dépôt public : deux paquets npm publiés ensemble, installés automatiquement par des projets
dépendants. Voir `AGENTS.md`.

## Pire panne (toujours Important)

Une version publiée qui casse un projet dépendant sans que le numéro le dise, ou qui embarque en
production ce qui ne devrait pas y être. Cherche en priorité :

- un changement cassant d'un export, du protocole de passerelle ou de la config livré en patch (ou en
  mineure à partir de 1.0), ou sans entrée dans `CHANGELOG.md` ;
- une dépendance ajoutée à `dependencies` ou `peerDependencies` de `packages/mcp-kit` (seul le SDK MCP
  y est permis ; l'outillage va dans `mcp-kit-dev`) ;
- `src/protocol.ts` qui importe quoi que ce soit ;
- un nom d'hôte, une URL interne ou un secret propre à un déploiement (dépôt public).

## Format

- Un fichier et une ligne par constat. Cinq constats au plus : les plus graves d'abord.
- Si un motif se répète dans plusieurs fichiers, le signaler une fois, avec un exemple.
- Style, nommage, formulation des commentaires : Nit.

## À sauter

- `package-lock.json`, `dist/`, fichiers générés.
- Ce que `npm run check` (pre-push et CI) vérifie déjà : formatage Prettier, types, ESLint, Knip,
  tests, build, et le manifeste du paquet runtime (`tests/manifest.test.ts`). Et le format des
  sujets de commit (hook `commit-msg`).
