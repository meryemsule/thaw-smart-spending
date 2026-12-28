import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const app = "app.thaw.mobile";
function adb(...args) {
  return execFileSync("adb", args, { encoding: "utf8", timeout: 45000 }).trim();
}
const shell = (...args) => adb("shell", ...args);
if (adb("get-state") !== "device" || shell("getprop", "ro.kernel.qemu") === "1")
  throw Error("Connect one physical Android device");
if (!shell("pm", "path", app).includes("package:"))
  throw Error("Install THAW first");
const start = (route, cold = false) =>
  shell(
    "am",
    "start",
    "-W",
    ...(cold ? ["-S"] : []),
    "-a",
    "android.intent.action.VIEW",
    "-d",
    "thaw://" + route,
    "-n",
    app + "/.MainActivity",
  );
const launch = [];
for (let i = 0; i < 5; i++) {
  const output = start("home", true);
  const ms = output.match(/TotalTime:\s*(\d+)/);
  if (!ms || !output.includes("Status: ok")) throw Error(output);
  launch.push(Number(ms[1]));
  await delay(2500);
}
shell("dumpsys", "gfxinfo", app, "reset");
for (const route of ["add", "home", "goals", "profile", "home"]) {
  start(route);
  await delay(1600);
}
const graphics = shell("dumpsys", "gfxinfo", app);
const memory = shell("dumpsys", "meminfo", app);
function read(text, re) {
  const hit = text.match(re);
  return hit ? Number(hit[1]) : null;
}
const report = {
  date: new Date().toISOString(),
  model: shell("getprop", "ro.product.model"),
  android: shell("getprop", "ro.build.version.release"),
  version: shell("dumpsys", "package", app).match(/versionName=(\S+)/)?.[1],
  androidLaunchMs: launch,
  medianMs: [...launch].sort((a, b) => a - b)[2],
  frames: read(graphics, /Total frames rendered:\s*(\d+)/),
  jankyFrames: read(graphics, /Janky frames:\s*(\d+)/),
  pssKB: read(memory, /TOTAL PSS:\s*(\d+)/),
};
console.log(report);
writeFileSync("device-report.json", JSON.stringify(report, null, 2));
if (!report.frames || report.pssKB === null) {
  console.error("Incomplete measurement");
  process.exitCode = 1;
}
