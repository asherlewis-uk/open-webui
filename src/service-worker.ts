/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `ow-shell-${version}`;
const PRECACHE = [...build, ...files];

const isPrivatePath = (url: URL) =>
	url.pathname.startsWith('/api/') ||
	url.pathname.startsWith('/ollama') ||
	url.pathname.startsWith('/openai') ||
	url.pathname.startsWith('/ws') ||
	url.pathname.startsWith('/cache') ||
	url.pathname === '/manifest.json';

const isAuthenticated = (request: Request) => request.headers.has('authorization');

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches.open(CACHE).then(async (cache) => {
			await Promise.all(
				PRECACHE.map((path) =>
					cache.add(path).catch(() => {
						/* skip missing optional assets */
					})
				)
			);
		})
	);
	sw.skipWaiting();
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
	);
	sw.clients.claim();
});

sw.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;
	if (isPrivatePath(url) || isAuthenticated(request)) return;

	const cacheable =
		url.pathname.startsWith('/_app/') ||
		url.pathname.startsWith('/static/') ||
		url.pathname.startsWith('/assets/') ||
		PRECACHE.includes(url.pathname) ||
		request.mode === 'navigate';

	if (!cacheable) return;

	event.respondWith(
		caches.open(CACHE).then(async (cache) => {
			if (request.mode === 'navigate') {
				try {
					const fresh = await fetch(request);
					return fresh;
				} catch {
					return (await cache.match('/')) || (await cache.match(request)) || Response.error();
				}
			}

			const cached = await cache.match(request);
			if (cached) return cached;

			const response = await fetch(request);
			if (response.ok && response.type === 'basic') {
				cache.put(request, response.clone());
			}
			return response;
		})
	);
});
