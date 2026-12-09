import { create } from "zustand";

export interface ToastItem {
  id: string;
  message: string;
  messageKey?: ToastMessageKey;
  values?: Record<string, string | number>;
  type: "ok" | "error" | "info";
}

export type ToastMessageKey =
  | "careerStartError"
  | "saveProgressError"
  | "saveAccessError"
  | "marketOfferExpired"
  | "marketTransferError"
  | "marketOfferReceived"
  | "marketListingUnavailable"
  | "marketPlayerRemoved"
  | "marketPlayerListed"
  | "seasonStarted"
  | "seasonNotFinished"
  | "transferProposalAccepted"
  | "transferProposalRejected";

export interface ToastState {
  toasts: ToastItem[];
  addToast: (props: ToastProps) => void;
  removeToast: (id: string) => void;
}

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (props) => {
    const id = crypto.randomUUID();
    set((state) => ({
      toasts: [...state.toasts, { id, ...props, message: props.message ?? "" }],
    }));

    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      }));
    }, 3500);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
export default useToastStore;

interface ToastProps {
  message?: string;
  messageKey?: ToastMessageKey;
  values?: Record<string, string | number>;
  type: "ok" | "error" | "info";
}

export function toast(props: ToastProps): void {
  if (!props.message && !props.messageKey) {
    throw new Error("A toast must provide either a message or a message key.");
  }
  useToastStore.getState().addToast(props);
}
