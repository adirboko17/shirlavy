export const GTM_ID = "GTM-P8XN6HRM";

type DataLayerEntry = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
  }
}

export function pushDataLayer(entry: DataLayerEntry) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(entry);
}

export function pushEvent(event: string, params: DataLayerEntry = {}) {
  pushDataLayer({ event, ...params });
}
