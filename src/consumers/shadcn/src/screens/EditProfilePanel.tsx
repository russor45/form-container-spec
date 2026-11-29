import { useId } from 'react'
import { FormContainer, type CloseReason, type FormValues } from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

interface Profile {
  firstName: string
  lastName: string
  email: string
}

interface EditProfilePanelProps {
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  profile: Profile
  api?: Api
}

export function EditProfilePanel({ open, onOpenChange, profile, api = defaultApi }: EditProfilePanelProps) {
  const id = useId()

  return (
    <FormContainer
      position="right"
      mobilePosition="bottom"
      title="Edit profile"
      preventCloseWhenDirty
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={(data: FormValues) => settle(api.saveProfile(data))}
      footer={({ isSubmitting, requestClose }) => (
        <>
          {/* Guarded close requests are rejected while there are changes, so offer a way out (§8). */}
          <Button type="button" variant="ghost" className="mr-auto" onClick={() => onOpenChange(false)}>
            Discard changes
          </Button>
          <Button type="button" variant="outline" onClick={() => requestClose('cancel')}>Cancel</Button>
          <Button type="submit" aria-disabled={isSubmitting || undefined}>Save</Button>
        </>
      )}
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-first-name`}>First name</Label>
          <Input id={`${id}-first-name`} name="firstName" defaultValue={profile.firstName} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-last-name`}>Last name</Label>
          <Input id={`${id}-last-name`} name="lastName" defaultValue={profile.lastName} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-email`}>Email</Label>
          <Input id={`${id}-email`} name="email" type="email" defaultValue={profile.email} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-bio`}>Bio</Label>
          <Textarea id={`${id}-bio`} name="bio" />
        </div>
      </div>
    </FormContainer>
  )
}
