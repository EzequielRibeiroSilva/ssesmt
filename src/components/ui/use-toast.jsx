import { toast as sonnerToast } from "sonner";

export function useToast() {
  return {
    toast: ({ title, description, variant = "default" }) => {
      if (variant === "destructive") {
        sonnerToast.error(title || description);
      } else if (variant === "success") {
        sonnerToast.success(title || description);
      } else {
        sonnerToast(title || description);
      }
    },
    dismiss: sonnerToast.dismiss,
  };
}

export const toast = {
  success: (message) => sonnerToast.success(message),
  error: (message) => sonnerToast.error(message),
  info: (message) => sonnerToast(message),
  dismiss: sonnerToast.dismiss,
};
