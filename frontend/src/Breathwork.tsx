import { useState } from 'react'
import IceBathBreathwork from './IceBathBreathwork'

interface Routine {
  id: string
  name: string
}

const ROUTINES: Routine[] = [{ id: 'ice-bath', name: 'Ice Bath Breathwork' }]

export default function Breathwork() {
  const [routineId, setRoutineId] = useState<string | null>(null)

  if (routineId === 'ice-bath') {
    return <IceBathBreathwork onBack={() => setRoutineId(null)} />
  }

  return (
    <div className="breathwork">
      <div className="breathwork-idle">
        <p className="breathwork-title">Breathwork</p>
        <ul className="routine-list">
          {ROUTINES.map((routine) => (
            <li key={routine.id}>
              <button className="routine-item" onClick={() => setRoutineId(routine.id)}>
                {routine.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
