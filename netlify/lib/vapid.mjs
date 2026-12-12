import webpush from "web-push";

export function setup(keys) {
  const subject = process.env.URL && process.env.URL.startsWith("https://") ? process.env.URL : "mailto:teacher-alarm@example.com";
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  return webpush;
}
export function generate() { return webpush.generateVAPIDKeys(); }
