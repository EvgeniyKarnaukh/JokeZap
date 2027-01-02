// A route handler sends the status before any HTML. A streamed page rewrite
// would otherwise replace the Proxy's 503 with 200.
export function GET() {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,follow"><title>Temporarily unavailable | JokeZap</title>
<style>
:root{color-scheme:light dark;--paper:#f8f9f5;--ink:#171817;--muted:#656861;--white:#fff;--line:#e7e9e2;--zap:#d5fc4b}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--paper:#20221f;--ink:#f4f5ef;--muted:#b9bcb4;--white:#161815;--line:#42463d}}
:root[data-theme=dark]{--paper:#20221f;--ink:#f4f5ef;--muted:#b9bcb4;--white:#161815;--line:#42463d}
*{box-sizing:border-box}body{margin:0;background:var(--white);color:var(--ink);font:16px/1.55 Arial,Helvetica,sans-serif}
header{border-bottom:1px solid var(--line);padding:16px max(16px,calc((100% - 1160px)/2));font-size:21px;font-weight:850}header a{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:inherit;letter-spacing:-1px}.brand-mark{display:grid;place-items:center;width:31px;height:31px;background:var(--zap);color:#171817;border-radius:10px}.brand-mark svg{width:23px;height:23px}.brand-accent{color:#79a908}
main{width:min(720px,calc(100% - 32px));margin:48px auto;min-height:45vh}h1{font-size:clamp(28px,5vw,44px);line-height:1.15;letter-spacing:-.04em;margin:8px 0 16px}.eyebrow{font-size:12px;letter-spacing:.08em;font-weight:700;color:var(--muted)}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px}nav a{display:inline-flex;align-items:center;min-height:44px;border:1px solid var(--line);border-radius:24px;color:var(--ink);text-decoration:none;padding:8px 16px;font-weight:650}nav a:first-child{background:var(--zap);color:#171817}a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
</style><script>try{document.documentElement.dataset.theme=localStorage.getItem("jokezap-theme")||"system"}catch{}</script>
</head><body><header><a href="/" aria-label="JokeZap home"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><path d="M16.6 2.8 6.2 15.4h6.4l-1.2 9.8 10.4-13h-6.4l1.2-9.4Z" fill="currentColor"/></svg></span><span>Joke<span class="brand-accent">Zap</span></span></a></header>
<main role="alert"><p class="eyebrow">TEMPORARILY UNAVAILABLE</p><h1>That wasn’t part of the joke.</h1><p>Something went wrong while loading this page. Please try again.</p>
<nav aria-label="Recovery options"><a href="">Try again</a><a href="/">Go home</a><a href="/topics">Browse topics</a></nav></main></body></html>`, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Retry-After": "30",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
