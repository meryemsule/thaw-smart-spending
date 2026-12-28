import { registerRootComponent } from "expo";
import App from "./App";
import { startMonitoring } from "./src/infrastructure/monitoring";
startMonitoring();
registerRootComponent(App);
