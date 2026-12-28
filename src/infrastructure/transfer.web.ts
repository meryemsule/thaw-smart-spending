export async function exportData(text: string) {
  const href = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = "THAW-" + Date.now() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
