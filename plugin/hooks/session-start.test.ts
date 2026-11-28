import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const sessionId = "197a618c-abcb-4594-80b4-e2cb6f03cb3b";
const payload = JSON.stringify({
	session_id: sessionId,
	transcript_path: "/private/fixture-transcript.jsonl",
	cwd: "/private/fixture-cwd",
	prompt: "fixture prompt",
});

const tempDirs: string[] = [];

afterEach(() => {
	for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true });
});

function expectedReport(id: string, source: string) {
	return [
		"session",
		"report",
		"--id",
		id,
		"--source",
		source,
		"--status",
		"idle",
		"--revision",
		"1",
	];
}

function fixture(overrides: Record<string, string> = {}, cliExit = 0) {
	const dir = mkdtempSync(join(tmpdir(), "bisque-session-hook-"));
	tempDirs.push(dir);
	const fakeCli = join(dir, "bisque");
	const argsFile = join(dir, "args");
	writeFileSync(
		fakeCli,
		`#!/bin/sh\nprintf '%s\\n' "$@" > "$ARGS_FILE"\nprintf "fixture output" >&2\nexit ${cliExit}\n`,
	);
	chmodSync(fakeCli, 0o700);
	const env = {
		PATH: dir,
		BISQUE_AUTH_TOKEN: "fixture-token",
		ARGS_FILE: argsFile,
		BISQUE_SESSION_REPORTING: "1",
		BISQUE_API_ENDPOINT: "https://fixture.invalid",
		...overrides,
	};
	return {
		env,
		readArgs: () =>
			existsSync(argsFile) ? readFileSync(argsFile, "utf8").trimEnd().split("\n") : [],
	};
}

function run(input: string, overrides: Record<string, string> = {}, cliExit = 0) {
	const { env, readArgs } = fixture(overrides, cliExit);
	const result = spawnSync(process.execPath, [join(import.meta.dirname, "session-start.mjs")], {
		input,
		env,
		encoding: "utf8",
		timeout: 5000,
	});
	return { ...result, args: readArgs() };
}

describe("Claude Code SessionStart hook", () => {
	it("registers the script for SessionStart under the plugin root", async () => {
		const { readFile } = await import("node:fs/promises");
		const config = JSON.parse(await readFile(join(import.meta.dirname, "hooks.json"), "utf8"));
		expect(config.hooks.SessionStart[0].hooks[0]).toMatchObject({
			type: "command",
			command: expect.stringContaining(`\${CLAUDE_PLUGIN_ROOT}/hooks/session-start.mjs`),
		});
	});

	it("registers standalone Claude at revision 1 with no metadata", () => {
		const result = run(payload);
		expect(result.status).toBe(0);
		expect(result.stdout).toBe("");
		expect(result.args).toEqual(expectedReport(`claude-code:${sessionId}`, "claude-code"));
		expect(result.stderr).toBe("");
	});

	it.each([
		"fixture-worker_1.deck:run",
		"a".repeat(117),
	])("uses the managed Agent Deck identity %s at revision 1", (deckId) => {
		const result = run(payload, { AGENTDECK_SESSION_ID: deckId });
		expect(result.status).toBe(0);
		expect(result.stdout).toBe("");
		expect(result.args).toEqual(expectedReport(`agent-deck:${deckId}`, "agent-deck"));
		expect(result.stderr).toBe("");
	});

	it.each([
		"",
		".",
		"..",
		"bad/id",
		"bad id",
		"bad\n",
		"a".repeat(118),
	])("falls back to the Claude identity when the managed ID is invalid", (deckId) => {
		const result = run(payload, { AGENTDECK_SESSION_ID: deckId });
		expect(result.status).toBe(0);
		expect(result.args).toEqual(expectedReport(`claude-code:${sessionId}`, "claude-code"));
	});

	it.each([
		"http://127.0.0.1:4210",
		"http://localhost:4210",
		"http://[::1]:4210",
	])("allows the loopback fixture endpoint %s", (endpoint) => {
		const result = run(payload, { BISQUE_API_ENDPOINT: endpoint });
		expect(result.status).toBe(0);
		expect(result.args).toEqual(expectedReport(`claude-code:${sessionId}`, "claude-code"));
		expect(result.stderr).toBe("");
	});

	it.each([
		"http://remote.invalid",
		"http://localhost.fixture.invalid",
		"http://127.0.0.2",
		"https://fixture.invalid?fixture=query",
		"https://fixture.invalid#fragment",
		"https://fixture.invalid?",
		"https://fixture.invalid#",
		"https://@fixture.invalid",
		"https://\t/@fixture.invalid",
	])("does not launch Bisque for the unsafe endpoint %s", (endpoint) => {
		const result = run(payload, { BISQUE_API_ENDPOINT: endpoint });
		expect(result.status).toBe(0);
		expect(result.args).toEqual([]);
		expect(result.stderr).toBe("");
	});

	it.each([
		{ BISQUE_SESSION_REPORTING: "" },
		{ BISQUE_SESSION_REPORTING: "0" },
		{ BISQUE_SESSION_REPORTING: "true" },
		{ BISQUE_API_ENDPOINT: "" },
		{ BISQUE_API_ENDPOINT: "not a URL" },
		{ BISQUE_API_ENDPOINT: "https://fixture:fixture@fixture.invalid" },
	])("stays inert with incomplete configuration %j", (env) => {
		const result = run(payload, { AGENTDECK_SESSION_ID: "fixture-worker", ...env });
		expect(result.args).toEqual([]);
		expect(result.status).toBe(0);
		expect(result.stdout).toBe("");
		expect(result.stderr).toBe("");
	});

	it.each([
		"not JSON",
		"null",
		"[]",
		"{}",
		'{"session_id":"path/like"}',
		" ".repeat(65537),
	])("ignores malformed or oversized input", (input) => {
		const result = run(input, { AGENTDECK_SESSION_ID: "fixture-worker" });
		expect(result.args).toEqual([]);
		expect(result.status).toBe(0);
		expect(result.stdout).toBe("");
		expect(result.stderr).toBe("");
	});

	it("accepts bounded managed input and skips a payload over the size limit", () => {
		const env = { AGENTDECK_SESSION_ID: "fixture-worker" };
		const bounded = payload.padEnd(65_536);
		expect(run(bounded, env).args).toEqual(
			expectedReport("agent-deck:fixture-worker", "agent-deck"),
		);
		expect(run(`${bounded} `, env).args).toEqual([]);
	});

	it("reports a CLI failure non-fatally without exposing child output", () => {
		const result = run(payload, {}, 1);
		expect(result.status).toBe(0);
		expect(result.stdout).toBe("");
		expect(result.stderr.trim()).toBe("Bisque session report failed.");
	});

	it("bounds time spent waiting for hook input", async () => {
		const { env, readArgs } = fixture({ AGENTDECK_SESSION_ID: "fixture-worker" });
		const child = spawn(process.execPath, [join(import.meta.dirname, "session-start.mjs")], {
			env,
			stdio: ["pipe", "ignore", "ignore"],
			timeout: 5000,
		});
		await expect(new Promise((resolve) => child.once("exit", resolve))).resolves.toBe(0);
		expect(readArgs()).toEqual([]);
	});
});
