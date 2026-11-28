// FormContainer Protocol Types
// Spec reference: protocol §4, §6, §7, §8.1; Appendices G, J

export type FormContainerPosition =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'
  | 'inline';

export type FormContainerFooterPlacement = 'insideForm' | 'outsideForm';

export type FormContainerMobilePosition = FormContainerPosition | undefined;

export type SubmitResult =
  | { status: 'success'; data?: any }
  | { status: 'error'; errors: ErrorDetails; retry?: () => void }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }
  | { status: 'pending'; progress?: number };

export interface ErrorDetails {
  fields?: Record<string, string>;
  global?: string[];
}

export interface FormContainerProps {
  // Required positioning
  position: FormContainerPosition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: Record<string, any>
  ) => void | SubmitResult | Promise<SubmitResult>;

  // Optional styling
  className?: string;
  zIndex?: number;

  // Responsive positioning
  mobilePosition?: FormContainerMobilePosition;

  // Footer placement
  footerPlacement?: FormContainerFooterPlacement; // default: 'insideForm'

  // Form behavior
  closeOnSuccess?: boolean; // default: true
  preventCloseWhenDirty?: boolean; // default: false

  // Event handlers
  onDirtyChange?: (isDirty: boolean) => void;
  onCloseStart?: () => Promise<boolean> | boolean;
  onCloseComplete?: () => void;

  // Performance hints
  lazy?: boolean; // default: false
  debounceMs?: number; // default: 300
}

// State exposure (protocol §7)
export interface FormContainerState {
  isDirty: boolean;
  isSubmitting: boolean;
}

// Slot contracts (Appendix G)
export interface FormContainerSlots {
  header?: () => unknown;
  content: () => unknown;
  footer?: () => unknown;
  notifications?: () => unknown;
}