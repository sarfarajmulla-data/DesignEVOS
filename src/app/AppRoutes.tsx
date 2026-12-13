import type { ReactNode } from "react";
import Shell, { PageHeader } from "./Shell";
import { Overview, Fleet, VehicleDetail, Scheduler, Energy } from "./pages1";
import { Battery, Sustainability, Explain } from "./pages2";
import Forecasts from "./forecast";
import Stations from "./stations";
import { Scenarios, Alerts, Settings, Methodology } from "./pages3";
import { Datasets } from "./pages4";
import { Maintenance } from "./pages5";
import { ButtonLink } from "../components/ui";
import { DriverHome } from "./driver";

const PAGES: Record<string, (p?: string) => ReactNode> = {
  overview: () => <Overview />,
  fleet: (p) => (p ? <VehicleDetail id={p} /> : <Fleet />),
  scheduler: () => <Scheduler />,
  energy: () => <Energy />,
  battery: () => <Battery />,
  forecasts: () => <Forecasts />,
  sustainability: () => <Sustainability />,
  explain: (p) => <Explain id={p} />,
  maintenance: () => <Maintenance />,
  scenarios: () => <Scenarios />,
  stations: () => <Stations />,
  // Old links: these two pages were merged into others.
  experiments: () => <Scenarios />,
  system: () => <Energy />,
  alerts: () => <Alerts />,
  datasets: () => <Datasets />,
  settings: () => <Settings />,
  methodology: () => <Methodology />,
  driver: () => <DriverHome />,
};

export default function AppRoutes({ path }: { path: string }) {
  const [, , section = "overview", param] = path.split("/");
  const render = PAGES[section || "overview"];
  return (
    <Shell section={section || "overview"}>
      <div key={path} className="stagger">
        {render ? render(param) : (
          <>
            <PageHeader title="Page not found" sub={`There is no EVOS page at “${path}”.`} />
            <ButtonLink to="/app/overview" variant="secondary">Go to overview</ButtonLink>
          </>
        )}
      </div>
    </Shell>
  );
}
