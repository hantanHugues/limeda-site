# Limeda Creative House

Site de la maison, en Next.js et TypeScript.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # version finale, à lancer avec npm start
```

`PAGES=1 npm run build` produit un site statique dans `out/`, pour GitHub Pages.

## Où modifier quoi

| Quoi | Fichier |
| --- | --- |
| Ajouter une création | déposer la photo dans `public/creations/<département>/` |
| Métiers, prestations, tarifs, photos des départements | `src/data/departements.ts` |
| Téléphone, WhatsApp, e-mail, réseaux | `src/data/contact.ts` |
| Couleurs et typographie | `src/styles/base.css` |
| Masque et plaque de verre en 3D de l'ouverture | `src/lib/masque/` (three.js) |
| Image montrée quand on partage le lien | `src/app/opengraph-image.jpg` (1200 × 630) |
| Effet de verre | `src/styles/verre.css` |
| Sections de la page | `src/components/` |

Les créations s'affichent dans l'ordre des noms de fichier : `01.webp`, `02.webp`…
