import { AnimatePresence, motion } from 'motion/react'

/** Garde la demande à portée de main dès qu'une prestation est choisie. */
export function Rappel({ nombre }: { nombre: number }) {
  return (
    <AnimatePresence>
      {nombre > 0 && (
        <motion.a
          className="btn rappel"
          href="#demande"
          initial={{ y: 90, x: '-50%' }}
          animate={{ y: 0, x: '-50%' }}
          exit={{ y: 90, x: '-50%' }}
        >
          Ma demande ({nombre})
        </motion.a>
      )}
    </AnimatePresence>
  )
}
