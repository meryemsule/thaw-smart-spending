import { QueryClient } from "@tanstack/react-query";
import { quoteSchema } from "../domain/validation";
export const queries = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30000, gcTime: 120000 },
  },
});
export async function apiFetch(url: string, options: RequestInit) {
  if (process.env.EXPO_PUBLIC_FIREBASE_MODE !== "live")
    return fetch(url, options);
  if (
    !url.startsWith("https://") &&
    !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)
  )
    throw Error("HTTPS required");
  const { getAuth } = await import("firebase/auth");
  const account = getAuth().currentUser;
  if (!account) throw Error("Sign in");
  const token = await account.getIdToken();
  return fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: "Bearer " + token },
  });
}
export function lookup(api: string, url: string, refresh = false) {
  return queries.fetchQuery({
    queryKey: ["price", api, url],
    staleTime: refresh ? 0 : 30000,
    queryFn: async ({ signal }) => {
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 10000);
      const cancel = () => controller.abort();
      signal.addEventListener("abort", cancel);
      try {
        const res = await apiFetch(api + "/product", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ url }),
        });
        if (!res.ok) throw Error("Unavailable");
        const raw = await res.json();
        if (raw?.price === null)
          return quoteSchema
            .extend({ price: quoteSchema.shape.price.nullable() })
            .parse(raw);
        return quoteSchema.parse(raw);
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
      }
    },
  });
}
