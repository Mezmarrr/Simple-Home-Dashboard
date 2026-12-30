import { QueryClient } from "@tanstack/react-query";
export const client = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 15000,
      gcTime: 600000,
      networkMode: "always",
    },
  },
});
