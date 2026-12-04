import { test } from "node:test";
import assert from "node:assert/strict";
import { asked, cleanupTmpDir, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";

function run(dir, tool_name) {
  return runHook(
    "uitgaand-poort.mjs",
    { hook_event_name: "PreToolUse", tool_name, tool_input: {}, cwd: dir },
    { CLAUDE_PROJECT_DIR: dir },
  );
}

const SENDERS = [
  "mcp__gmail__send_email",
  "mcp__google-docs__sendEmail",
  "mcp__chat__send_message",
  "mcp__mail__SEND_EMAIL",
  "mcp__google-docs__sendDraft",
  "mcp__mail__send_draft",
  "mcp__mail__message_reply",
  "mcp__mail__message_forward",
  "mcp__mail__MESSAGE_FORWARD",
];

const PASSERS = [
  "mcp__gmail__draft_email",
  "mcp__gmail__create_draft",
  "mcp__google-docs__updateDraft",
  "mcp__gmail__search_emails",
  "mcp__gmail__read_email",
  "mcp__google-docs__replyToComment",
  "Write",
  "Bash",
  "SendMessage",
  "mcp__playwright__browser_click",
];

for (const name of SENDERS) {
  test(`uitgaand-poort: vraagt toestemming voor ${name}`, () => {
    const dir = makeTmpProjectDir("aios-uitgaand-");
    try {
      const result = run(dir, name);
      assert.ok(asked(result));
      assert.equal(
        parseHookStdout(result).hookSpecificOutput.permissionDecisionReason,
        "Dit verstuurt iets naar buiten. Klopt de inhoud en de ontvanger?",
      );
    } finally {
      cleanupTmpDir(dir);
    }
  });
}

for (const name of PASSERS) {
  test(`uitgaand-poort: laat ${name} door`, () => {
    const dir = makeTmpProjectDir("aios-uitgaand-");
    try {
      assert.equal(run(dir, name).stdout.trim(), "");
    } finally {
      cleanupTmpDir(dir);
    }
  });
}

test("uitgaand-poort: uitgaandExtra voegt een patroon toe", () => {
  const dir = makeTmpProjectDir("aios-uitgaand-", { uitgaandExtra: ["slack__post", "publish"] });
  try {
    assert.ok(asked(run(dir, "mcp__slack__post_message")));
    assert.ok(asked(run(dir, "mcp__cms__Publish_page")));
    assert.equal(run(dir, "mcp__cms__list_pages").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("uitgaand-poort: uitgaandVrij neemt een tool uit de poort en wint van Extra", () => {
  const dir = makeTmpProjectDir("aios-uitgaand-", {
    uitgaandExtra: ["publish"],
    uitgaandVrij: ["^mcp__intern__send_log$", "publish_preview"],
  });
  try {
    assert.equal(run(dir, "mcp__intern__send_log").stdout.trim(), "");
    assert.equal(run(dir, "mcp__cms__publish_preview").stdout.trim(), "");
    assert.ok(asked(run(dir, "mcp__intern__send_mail")));
    assert.ok(asked(run(dir, "mcp__cms__publish_page")));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("uitgaand-poort: ongeldige regex in aios.json valt terug op gewone tekst", () => {
  const dir = makeTmpProjectDir("aios-uitgaand-", { uitgaandExtra: ["notify("] });
  try {
    assert.ok(asked(run(dir, "mcp__crm__notify(klant")));
    assert.equal(run(dir, "mcp__crm__list").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("uitgaand-poort: kapotte aios.json -> ingebouwde regels blijven werken", () => {
  const dir = makeTmpProjectDir("aios-uitgaand-", "{kapot");
  try {
    assert.ok(asked(run(dir, "mcp__gmail__send_email")));
    assert.equal(run(dir, "mcp__gmail__draft_email").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("uitgaand-poort: kapotte of lege stdin -> stil doorlaten", () => {
  const dir = makeTmpProjectDir("aios-uitgaand-");
  try {
    const empty = runHook("uitgaand-poort.mjs", undefined, { CLAUDE_PROJECT_DIR: dir });
    assert.equal(empty.status, 0);
    assert.equal(empty.stdout.trim(), "");
    const garbage = runHook("uitgaand-poort.mjs", "geen-json", { CLAUDE_PROJECT_DIR: dir });
    assert.equal(garbage.stdout.trim(), "");
    const noTool = runHook("uitgaand-poort.mjs", { hook_event_name: "PreToolUse" }, { CLAUDE_PROJECT_DIR: dir });
    assert.equal(noTool.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});
