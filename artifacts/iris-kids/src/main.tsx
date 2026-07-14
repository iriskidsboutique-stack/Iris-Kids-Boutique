import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setAuthTokenGetter, listProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import App from "./App";
import "./index.css";

setAuthTokenGetter(() => sessionStorage.getItem("iris_admin_token"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 2, staleTime: 10 * 60_000, gcTime: 30 * 60_000 },
  },
});

try {
  const cached = localStorage.getItem("iris_products_cache");
  if (cached) queryClient.setQueryData(getListProductsQueryKey(), JSON.parse(cached));
} catch {}
queryClient.prefetchQuery({ queryKey: getListProductsQueryKey(), queryFn: () => listProducts() });

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
);
