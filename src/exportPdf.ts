export async function exportPdf(html: string) {
  const Print = await import("expo-print");
  const Sharing = await import("expo-sharing");
  if (!(await Sharing.isAvailableAsync())) return Print.printAsync({ html });
  const file = await Print.printToFileAsync({ html, width: 595, height: 842 });
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
  });
}
