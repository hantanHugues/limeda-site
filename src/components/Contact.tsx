import { CONTACT, RESEAUX } from '../data/contact'

export function Contact() {
  const [compte, domaine] = CONTACT.email.split('@')
  return (
    <section className="con" id="contact">
      <h2 className="lecteur">Contact</h2>
      <a className="con-numero" href={`https://wa.me/${CONTACT.whatsapp.numero}`} target="_blank" rel="noopener">
        <small>WhatsApp</small>
        {CONTACT.whatsapp.affiche}
      </a>
      <div className="con-lignes">
        <a href={`tel:${CONTACT.telephone.numero}`}>{CONTACT.telephone.affiche}</a>
        <a href={`mailto:${CONTACT.email}`}>
          {compte}
          <wbr />@{domaine}
        </a>
        <span>{CONTACT.adresse}</span>
      </div>
      <ul className="reseaux">
        {RESEAUX.map((r) => (
          <li key={r.nom}>
            <small>{r.nom}</small>
            {r.url ? (
              <a href={r.url} target="_blank" rel="noopener">
                {r.compte}
              </a>
            ) : (
              <span>{r.compte}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
