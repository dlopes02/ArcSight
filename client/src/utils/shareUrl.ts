const PUBLIC_URL = 'https://dlopes02.github.io/ArcSight/';

/** The .exe versions run on localhost, which nobody else can open, so they share the website. */
export function getShareUrl(): string {
  const { protocol, hostname, href } = window.location;
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  return protocol.startsWith('http') && !isLocal ? href : PUBLIC_URL;
}
