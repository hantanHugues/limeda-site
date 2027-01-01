import { Site } from '../components/Site'
import { lireCreations } from '../lib/creations'

export default async function Page() {
  return <Site creations={await lireCreations()} />
}
