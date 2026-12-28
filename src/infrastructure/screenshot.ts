import * as Picker from "expo-image-picker";
import { File } from "expo-file-system";
export async function screenshot(_file?: unknown) {
  const result = await Picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 1,
  });
  if (result.canceled) return null;
  const image = result.assets[0];
  try {
    const reader = (await import("@react-native-ml-kit/text-recognition"))
      .default;
    return (await reader.recognize(image.uri)).text;
  } finally {
    const { Paths } = await import("expo-file-system");
    if (
      image.uri.startsWith(Paths.cache.uri + "/") ||
      image.uri.startsWith(Paths.cache.uri.replace(/\/$/, "") + "/")
    ) {
      const file = new File(image.uri);
      if (file.exists) file.delete();
    }
  }
}
