import type { IProject } from "@/models";
import { useProjectStore } from "@/store/project.store";
import { useNavigate } from "react-router";

/**
 * Enters one environment's dashboard from the console: selects its project group and the
 * environment, then navigates. Shared by the cards' environment tags and the city's floors so
 * both ways in behave the same.
 */
export const useOpenEnvironment = () => {
  const navigate = useNavigate();
  const { setTenantGroup, setSelectedProject } = useProjectStore();

  return (environment: IProject) => {
    try {
      setTenantGroup(environment.tenantGroupId);
      setSelectedProject(environment);
      navigate(`/app/${environment.itemId}/dashboard`);
    } catch (error) {
      console.error("Failed to switch environment", error);
    }
  };
};
