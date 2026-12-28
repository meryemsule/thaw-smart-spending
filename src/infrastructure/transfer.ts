import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
export async function exportData(text: string) {
  const file = new File(Paths.cache, "THAW-" + Date.now() + ".json");
  try {
    file.create();
    file.write(text);
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      UTI: "public.json",
    });
  } finally {
    if (file.exists) file.delete();
  }
}
