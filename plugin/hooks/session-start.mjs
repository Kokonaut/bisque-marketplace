import { spawnSync } from "node:child_process";

const opaqueId = /^[A-Za-z0-9._:-]+$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

function hasExplicitEndpoint() {
	const endpoint = process.env.BISQUE_API_ENDPOINT;
	if (!endpoint || endpoint !== endpoint.trim()) return false;
	const authority = /^https?:\/\/([^/?#\\]+)/i.exec(endpoint)?.[1];
	if (
		!authority ||
		authority.includes("@") ||
		/[?#\t\r\n]/.test(endpoint) ||
		!URL.canParse(endpoint)
	) {
		return false;
	}

	const url = new URL(endpoint);
	return (
		!url.username &&
		!url.password &&
		(url.protocol === "https:" ||
			(url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)))
	);
}

async function readSessionId() {
	const timer = setTimeout(() => process.stdin.destroy(), 1000);
	try {
		let input = "";
		for await (const chunk of process.stdin) {
			input += chunk;
			if (input.length > 65_536) return;
		}
		try {
			const id = JSON.parse(input)?.session_id;
			if (typeof id === "string" && uuid.test(id)) return id;
		} catch {
			// Ignore malformed hook input.
		}
	} finally {
		clearTimeout(timer);
	}
}

async function reportSessionStart() {
	if (process.env.BISQUE_SESSION_REPORTING !== "1" || !hasExplicitEndpoint()) return;

	try {
		const claudeId = await readSessionId();
		if (!claudeId) return;

		const deckSource = "agent-deck";
		const deckId = process.env.AGENTDECK_SESSION_ID;
		const useDeckId =
			deckId !== undefined &&
			deckSource.length + 1 + deckId.length <= 128 &&
			deckId !== "." &&
			deckId !== ".." &&
			opaqueId.test(deckId);
		const source = useDeckId ? deckSource : "claude-code";
		const id = useDeckId ? deckId : claudeId;

		const result = spawnSync(
			"bisque",
			[
				"session",
				"report",
				"--id",
				`${source}:${id}`,
				"--source",
				source,
				"--status",
				"idle",
				"--revision",
				"1",
			],
			{ stdio: "ignore", timeout: 2000, killSignal: "SIGKILL" },
		);
		if (result.status === 0) return;
	} catch {
		// Keep hook failures out of the session and avoid printing input or CLI output.
	}
	console.error("Bisque session report failed.");
}

await reportSessionStart();
