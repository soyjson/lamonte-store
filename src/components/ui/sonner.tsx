import { Toaster as Sonner, type ToasterProps } from "sonner";

function SonnerToaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="top-right"
      swipeDirections={["right", "top"]}
      richColors
      closeButton
      visibleToasts={5}
      offset={{ top: 16, right: 16 }}
      mobileOffset={{ top: 12, right: 12, left: 12 }}
      className="toaster lamonte-toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast rounded-xl border border-neutral-200 bg-white text-ink shadow-lg font-sans",
          title: "text-sm font-semibold text-ink",
          description: "text-xs text-ink-muted",
          actionButton:
            "rounded-lg bg-brand-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-green-dark",
          cancelButton:
            "rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-ink",
          closeButton: "lamonte-toast-close",
        },
      }}
      {...props}
    />
  );
}

export { SonnerToaster };
