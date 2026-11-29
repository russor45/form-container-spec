import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { EditProfilePanel } from '@/screens/EditProfilePanel'
import { RecordEditor } from '@/screens/RecordEditor'
import { SettingsDialog } from '@/screens/SettingsDialog'
import { SignUpDialog } from '@/screens/SignUpDialog'

const profile = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }

export function App() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [recordOpen, setRecordOpen] = useState(false)

  return (
    <main className="mx-auto grid max-w-xl gap-6 p-6">
      <h1 className="text-2xl font-semibold">FormContainer consumer example</h1>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setSettingsOpen(true)}>Settings</Button>
        <Button type="button" onClick={() => setProfileOpen(true)}>Edit profile</Button>
        <Button type="button" onClick={() => setSignUpOpen(true)}>Create account</Button>
        <Button type="button" variant="outline" onClick={() => setRecordOpen(true)}>Edit</Button>
      </div>

      <RecordEditor open={recordOpen} onOpenChange={setRecordOpen} recordId="1" />

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <EditProfilePanel open={profileOpen} onOpenChange={setProfileOpen} profile={profile} />
      <SignUpDialog open={signUpOpen} onOpenChange={setSignUpOpen} />
    </main>
  )
}
