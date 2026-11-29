import { X } from 'lucide-react'
import { useId, type Ref } from 'react'
import { FormContainer, type CloseReason, type FormContainerHandle, type FormValues } from '@/components/base/form-container'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  api?: Api
  /** The container's state and actions, for the parent. */
  ref?: Ref<FormContainerHandle>
}

export function SettingsDialog({ open, onOpenChange, api = defaultApi, ref }: SettingsDialogProps) {
  const themeId = useId()
  const languageId = useId()
  const notificationsId = useId()

  return (
    <FormContainer
      ref={ref}
      position="center"
      footerPlacement="outsideForm"
      open={open}
      onOpenChange={onOpenChange}
      onSubmit={(data: FormValues) => settle(api.saveSettings(data))}
      // A custom header renders exactly one heading, with the id that names the dialog (§8.1).
      header={({ titleId, requestClose }) => (
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">Application settings</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            onClick={() => requestClose('close-button')}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      // The footer sits outside the form, so its submit button names the form (§8.1).
      footer={({ formId, isSubmitting, requestClose }) => (
        <>
          <Button type="button" variant="outline" onClick={() => requestClose('cancel')}>Cancel</Button>
          <Button type="submit" form={formId} aria-disabled={isSubmitting || undefined}>Save</Button>
        </>
      )}
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={themeId}>Theme</Label>
          <Select name="theme" defaultValue="light">
            <SelectTrigger id={themeId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor={languageId}>Language</Label>
          <Select name="language" defaultValue="en">
            <SelectTrigger id={languageId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="fr">French</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id={notificationsId} name="notifications" value="on" />
          <Label htmlFor={notificationsId}>Notifications</Label>
        </div>
      </div>
    </FormContainer>
  )
}
