/* Coordonnées de la maison : à modifier ici, le site suit partout. */
export const CONTACT = {
  whatsapp: { numero: '2290153297400', affiche: '01 53 29 74 00' },
  telephone: { numero: '+2290143081883', affiche: '01 43 08 18 83' },
  email: 'limedacreativehouse01@gmail.com',
  adresse: 'Abomey-Calavi, Bénin',
}

export type Reseau = { nom: string; compte: string; url?: string }

/* Ajouter `url` rend la ligne cliquable. */
export const RESEAUX: Reseau[] = [
  { nom: 'Instagram', compte: 'lch_.01', url: 'https://www.instagram.com/lch_.01' },
  { nom: 'Facebook', compte: 'limeda SEHOUNKO' },
  { nom: 'TikTok', compte: 'Limedacreativehouse' },
  { nom: 'Chaîne WhatsApp', compte: 'communauté LCH' },
]
