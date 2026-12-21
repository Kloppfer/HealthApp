import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Profile } from './db'
import { DEFAULT_PROFILE, type ProfileData } from './energy'

const PROFILE_ID = 'me'

export function useProfile(): Profile | undefined {
  return useLiveQuery(async () => {
    const p = await db.profile.get(PROFILE_ID)
    return p ?? { id: PROFILE_ID, updatedAt: 0, ...DEFAULT_PROFILE }
  })
}

export async function saveProfile(data: ProfileData): Promise<void> {
  await db.profile.put({ id: PROFILE_ID, updatedAt: Date.now(), ...data })
}
