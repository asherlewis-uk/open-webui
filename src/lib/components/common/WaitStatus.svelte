<script lang="ts">
	import { onDestroy } from 'svelte';

	export let active = false;
	export let label = '';

	let elapsed = 0;
	let startedAt = 0;
	let timer: ReturnType<typeof setInterval> | null = null;

	const stop = () => {
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		elapsed = 0;
		startedAt = 0;
	};

	$: if (active) {
		if (!startedAt) {
			startedAt = Date.now();
			elapsed = 0;
			timer = setInterval(() => {
				elapsed = Date.now() - startedAt;
			}, 200);
		}
	} else {
		stop();
	}

	onDestroy(stop);

	$: showOrb = active && elapsed >= 2000;
</script>

{#if showOrb}
	<div class="ow-wait-status" role="status" aria-live="polite">
		<span class="ow-thinking-orb" aria-hidden="true"></span>
		{#if label}
			<span>{label}</span>
		{/if}
	</div>
{/if}
