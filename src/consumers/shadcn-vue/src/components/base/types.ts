// Form Container Protocol Types
// Generated from spec/protocol.md
// Follows ShadCN Vue and Nuxt coding standards

export type FormContainerPosition =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'
  | 'inline';

export type FormContainerFooterPlacement =
  | 'insideForm'
  | 'outsideForm';

export interface ErrorDetails {
  fields?: Record<string, string>;
  global?: string[];
}

export type SubmitResult =
  | { status: 'success'; data?: any }
  | { status: 'error'; errors: ErrorDetails; retry?: () => void }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }
  | { status: 'pending'; progress?: number; message?: string };

export interface FormContainerProps {
  // Positioning (required)
  position: FormContainerPosition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: Record<string, any>,
  ) => void | SubmitResult | Promise<SubmitResult>;

  className?: string;
  zIndex?: number;

  // Responsive positioning (optional)
  mobilePosition?: FormContainerPosition; // default: undefined

  // Footer placement (optional)
  footerPlacement?: FormContainerFooterPlacement; // default: 'insideForm'

  // Form behavior (optional)
  closeOnSuccess?: boolean; // default: true
  preventCloseWhenDirty?: boolean; // default: false

  // Event handlers (optional)
  onDirtyChange?: (isDirty: boolean) => void; // default: undefined
  onCloseStart?: () => Promise<boolean> | boolean; // default: undefined
  onCloseComplete?: () => void; // default: undefined

  // Performance hints (optional)
  lazy?: boolean; // default: false
  debounceMs?: number; // default: 300
}

// State exposure
export interface FormContainerState {
  isDirty: boolean;
  isSubmitting: boolean;
}