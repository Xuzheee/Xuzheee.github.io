import type { APIRoute } from 'astro';

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Redirecting</title><script>location.replace("/embeds/town/");</script></head><body></body></html>',
    {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }
  );
