import Image from 'next/image'
import logo from '../assets/img/logo.webp'

export function Footer() {
  return (
    <footer>
      <Image src={logo} alt="Limeda Creative House" width={132} height={132} />
      <p className="devise">CRÉER • SUBLIMER • INSPIRER.</p>
    </footer>
  )
}
