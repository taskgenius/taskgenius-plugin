// Watches Task Genius on community.obsidian.md so a hidden plugin or a failed
// review never goes unnoticed. Reads the public plugin page (no login), checks:
//   - the page loads and still lists the plugin;
//   - the directory shows the version in manifest.json (after a grace period);
//   - the scan of the current release has no Error-level ("high") findings;
//   - the page can still be parsed (a silent format change must not hide a problem).
// On a problem it opens or updates one GitHub issue and exits 1 (GitHub then
// emails about the failed scheduled run). When healthy it closes that issue.
//
// Env: GITHUB_TOKEN, GITHUB_REPOSITORY (set by Actions); DRY_RUN=1 skips GitHub
// writes; GRACE_DAYS (default 3); GITHUB_STEP_SUMMARY for the run summary.
import { appendFileSync, readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const PLUGIN_ID = manifest.id;
const PAGE_URL = `https://community.obsidian.md/plugins/${PLUGIN_ID}`;
const GRACE_DAYS = Number(process.env.GRACE_DAYS ?? 3);
const DRY_RUN = process.env.DRY_RUN === "1";
const REPO = process.env.GITHUB_REPOSITORY;
const TOKEN = process.env.GITHUB_TOKEN;
const ISSUE_TITLE = "Community directory alert: Task Genius";
const LABEL = "community-review";

async function fetchPage() {
	let last = "";
	for (let attempt = 1; attempt <= 3; attempt++) {
		try {
			const res = await fetch(PAGE_URL, {
				headers: {
					"User-Agent": "Mozilla/5.0 (compatible; taskgenius-community-review-watch/1.0; +https://github.com/taskgenius/taskgenius-plugin)",
					Accept: "text/html,application/xhtml+xml",
				},
				redirect: "follow",
				signal: AbortSignal.timeout(30000),
			});
			if (res.status === 404 || res.status === 410) return { status: res.status, html: "" };
			if (res.ok) return { status: res.status, html: await res.text() };
			last = `HTTP ${res.status}`;
		} catch (error) {
			last = String(error);
		}
		await new Promise((r) => setTimeout(r, attempt * 10000));
	}
	return { status: 0, html: "", error: last };
}

/** The page is a Next.js app; its content lives in `self.__next_f.push([1, "..."])` chunks. */
function decodeFlight(html) {
	const parts = [];
	for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)<\/script>/g)) {
		try {
			parts.push(JSON.parse(`"${m[1]}"`));
		} catch {
			parts.push(m[1]);
		}
	}
	return parts.length ? parts.join("\n") : html;
}

function parsePage(payload) {
	const pick = (re) => payload.match(re)?.[1];
	const severities = { high: 0, medium: 0, low: 0, info: 0 };
	for (const m of payload.matchAll(/\["\$","details","(high|medium|low|info):\d+:/g)) severities[m[1]]++;
	const errorTitles = [...payload.matchAll(/\["\$","details","high:\d+:((?:\\.|[^"\\])*)"/g)].map((m) => m[1].slice(0, 160));
	// Finding locations link to github.com/<repo>/blob/<commit>/..., i.e. the commit that was scanned.
	const shaCounts = new Map();
	for (const m of payload.matchAll(/https:\/\/github\.com\/[^/"]+\/[^/"]+\/blob\/([0-9a-f]{40})\//g)) shaCounts.set(m[1], (shaCounts.get(m[1]) ?? 0) + 1);
	const scannedSha = [...shaCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
	return {
		scannedSha,
		currentVersion: pick(/"children":"Current version"\}\],\["\$","div",null,\{"className":"[^"]*","children":"([^"]+)"/),
		reviewLabel: pick(/"children":"Review"\}\],\["\$","span",null,\{"className":"[^"]*","children":"([^"]+)"/),
		issuesTotal: pick(/"children":"(\d[\d,]*) issues? found by automated scans/),
		externalDomains: pick(/Plugin might make requests to (\d+) external domains?/),
		severities,
		errorTitles: [...new Set(errorTitles)],
	};
}

async function gh(path, init = {}) {
	const res = await fetch(`https://api.github.com${path}`, {
		...init,
		headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", ...init.headers },
	});
	if (!res.ok && res.status !== 404) throw new Error(`GitHub ${init.method ?? "GET"} ${path}: HTTP ${res.status} ${await res.text()}`);
	return res.status === 204 || res.status === 404 ? null : res.json();
}

async function releaseAgeDays(version) {
	if (!TOKEN || !REPO) return null;
	const rel = await gh(`/repos/${REPO}/releases/tags/${encodeURIComponent(version)}`);
	if (!rel?.published_at) return null;
	return (Date.now() - Date.parse(rel.published_at)) / 86400000;
}

async function tagCommit(version) {
	if (!TOKEN || !REPO) return null;
	return (await gh(`/repos/${REPO}/commits/${encodeURIComponent(version)}`))?.sha ?? null;
}

const page = await fetchPage();
const payload = page.html ? decodeFlight(page.html) : "";
const info = payload ? parsePage(payload) : null;
const expected = manifest.version;
const age = await releaseAgeDays(expected);
const expectedSha = await tagCommit(expected);
const problems = [];
const notes = [];

if (page.status === 404 || page.status === 410) {
	problems.push(`The plugin page returns HTTP ${page.status}: Task Genius may have been removed or hidden from the community directory. ${PAGE_URL}`);
} else if (!page.html) {
	problems.push(`Could not load ${PAGE_URL} after 3 attempts (${page.error}).`);
} else if (!info.currentVersion || info.issuesTotal === undefined) {
	problems.push(`The plugin page loaded but could not be parsed (version: ${info.currentVersion ?? "missing"}, scan summary: ${info.issuesTotal ?? "missing"}). The page format may have changed, or the plugin is no longer listed. Check ${PAGE_URL} and update .github/scripts/community-review-watch.mjs.`);
} else {
	const listed = info.currentVersion === expected;
	// Prefer the scanned commit; with zero findings there are no links, so fall back to the listed version.
	const scanned = info.scannedSha && expectedSha ? info.scannedSha === expectedSha : listed;
	const overdue = age !== null && age > GRACE_DAYS;
	const released = age === null ? "" : ` (released ${age.toFixed(1)} days ago)`;
	if (!listed) {
		const msg = `The directory still shows ${info.currentVersion}; manifest.json is ${expected}${released}.`;
		if (overdue) problems.push(`${msg} The directory has not picked up the release within ${GRACE_DAYS} days.`);
		else notes.push(`${msg} Waiting for the directory to update.`);
	} else if (!scanned) {
		const msg = `The directory lists ${expected}, but the review still covers commit ${info.scannedSha?.slice(0, 8)}, not ${expected} (${expectedSha?.slice(0, 8)})${released}.`;
		if (overdue) problems.push(`${msg} The release has not been rescanned within ${GRACE_DAYS} days.`);
		else notes.push(`${msg} Waiting for the rescan.`);
	}
	if (!scanned) notes.push(`The findings below are from the previous scan, not ${expected}.`);
	if (scanned && info.severities.high > 0) {
		problems.push(`The review of ${expected} has ${info.severities.high} Error-level finding(s), which can get the plugin hidden:\n${info.errorTitles.map((t) => `  - ${t}`).join("\n")}`);
	}
}

const lines = [
	`## Community directory check: ${PLUGIN_ID}`,
	"",
	"| | |",
	"|---|---|",
	`| Page | ${PAGE_URL} (HTTP ${page.status || "error"}) |`,
	`| Directory version | ${info?.currentVersion ?? "?"} (manifest.json: ${expected}) |`,
	`| Scanned commit | ${info?.scannedSha?.slice(0, 8) ?? "?"} (${expected}: ${expectedSha?.slice(0, 8) ?? "?"}) |`,
	`| Review label | ${info?.reviewLabel ?? "?"} |`,
	`| Issues from automated scans | ${info?.issuesTotal ?? "?"} (Errors ${info?.severities.high ?? "?"}, Warnings ${info?.severities.medium ?? "?"}, Info ${info?.severities.info ?? "?"}) |`,
	`| External domains | ${info?.externalDomains ?? "?"} |`,
	"",
	problems.length ? `### Problems\n\n${problems.map((p) => `- ${p}`).join("\n")}` : "### No problems",
	notes.length ? `\n### Notes\n\n${notes.map((n) => `- ${n}`).join("\n")}` : "",
].join("\n");
console.log(lines);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines}\n`);

if (!DRY_RUN && TOKEN && REPO) {
	const open = await gh(`/repos/${REPO}/issues?state=open&labels=${LABEL}&per_page=10`);
	const existing = (open ?? []).find((i) => i.title === ISSUE_TITLE);
	if (problems.length) {
		await gh(`/repos/${REPO}/labels`, { method: "POST", body: JSON.stringify({ name: LABEL, color: "d93f0b", description: "Alerts from the community directory watcher" }) }).catch(() => {});
		const body = `${lines}\n\nRun: ${process.env.GITHUB_SERVER_URL}/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}`;
		if (existing) await gh(`/repos/${REPO}/issues/${existing.number}/comments`, { method: "POST", body: JSON.stringify({ body }) });
		else await gh(`/repos/${REPO}/issues`, { method: "POST", body: JSON.stringify({ title: ISSUE_TITLE, body, labels: [LABEL] }) });
	} else if (existing) {
		await gh(`/repos/${REPO}/issues/${existing.number}/comments`, { method: "POST", body: JSON.stringify({ body: `Resolved: the latest check found no problems.\n\n${lines}` }) });
		await gh(`/repos/${REPO}/issues/${existing.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed" }) });
	}
}
process.exit(problems.length ? 1 : 0);
