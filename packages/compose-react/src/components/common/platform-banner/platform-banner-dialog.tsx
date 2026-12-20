import { Dialog } from "@/components/core/dialog/dialog";
import { PlatformBannerDetails } from "./platform-banner-details";
import type { IPlatformBannerDetails } from "./platform-banner.types";

export interface IPlatformBannerDialogProps {
  details: Pick<IPlatformBannerDetails, "title" | "content">;
  onClose: () => void;
}

/**
 * A banner's details window for users. Loaded lazily by the banner stack, so the window and its Markdown view stay
 * out of the app's first load. Escape, the overlay, the corner button and Close all close it.
 */
export default function PlatformBannerDialog({
  details,
  onClose,
}: Readonly<IPlatformBannerDialogProps>) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <PlatformBannerDetails
        details={details}
        className="w-[calc(100%-2rem)]"
      />
    </Dialog>
  );
}
