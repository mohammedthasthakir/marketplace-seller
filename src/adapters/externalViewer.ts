import * as WebBrowser from "expo-web-browser";

export async function openDocument(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("The document URL is not supported.");
  await WebBrowser.openBrowserAsync(url.toString());
}
