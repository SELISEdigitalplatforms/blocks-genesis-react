import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { notificationListenerService } from "@/services/notification-listener.service";
import { notificationService } from "@/services/notification.service";
import { useGetBlocksNotificationConfig } from "@/hooks/use-notifications";
import type { IDenormalizedPayload } from "@/models";

export function useNotificationSocket() {
  const { data: configData } = useGetBlocksNotificationConfig(0, 100);
  const queryClient = useQueryClient();

  notificationListenerService.connect();

  useEffect(() => {
    notificationListenerService.connect();
    return () => {
      notificationListenerService.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!configData?.configurations) return;

    const handlers = configData.configurations.map((config) => {
      const handler = (message: string) => {
        notificationService.getNotificationConfig(config, message);
        try {
          const notice =
            typeof message === "string" ? JSON.parse(message) : message;
          const denom = JSON.parse(
            notice.denormalizedPayload,
          ) as IDenormalizedPayload;

          if (denom?.title || denom?.description) {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
          }
        } catch (error) {
          console.error("Error processing notification message:", error);
        }
      };
      notificationListenerService.connection.on(config.notifyMethod, handler);
      return { method: config.notifyMethod, handler };
    });

    // Remove exactly these handlers when the configs change or the hook unmounts, so a refetch of the configs
    // does not add a second handler and one message is not dispatched twice.
    return () => {
      for (const { method, handler } of handlers) {
        notificationListenerService.connection.off(method, handler);
      }
    };
  }, [configData, queryClient]);
}
