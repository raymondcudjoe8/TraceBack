import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseBulkTimelineInput } from "../timeline-parser";

describe("parseBulkTimelineInput", () => {
  it("parses ISO timestamps, explicit tags, and sources", () => {
    const raw = `
2026-11-18T14:17:00Z [ALERT] (Datadog) checkout-api 5xx exceeded 15%
2026-11-18 14:44:00 [ArgoCD] @devon: Rolled back checkout-api to v2.40.3
    `;
    const parsed = parseBulkTimelineInput(raw, "2026-11-18T14:00:00Z");
    assert.equal(parsed.length, 2);

    assert.equal(parsed[0].timestamp, "2026-11-18T14:17:00.000Z");
    assert.equal(parsed[0].eventType, "ALERT");
    assert.equal(parsed[0].source, "Datadog");
    assert.equal(parsed[0].description, "checkout-api 5xx exceeded 15%");

    assert.equal(parsed[1].timestamp, "2026-11-18T14:44:00.000Z");
    assert.equal(parsed[1].eventType, "MITIGATION");
    assert.equal(parsed[1].source, "ArgoCD");
    assert.equal(parsed[1].authorName, "devon");
  });

  it("parses Slack-style HH:MM and AM/PM chat logs relative to incident date", () => {
    const raw = `
[14:21] @maya: Assumed Incident Commander for the outage
[2:36 PM] Priya Nair: Identified PgBouncer waiting connections > 400
15:04 UTC - Status page updated to Resolved
    `;
    const parsed = parseBulkTimelineInput(raw, "2026-11-18T14:00:00Z");
    assert.equal(parsed.length, 3);

    assert.equal(parsed[0].timestamp, "2026-11-18T14:21:00.000Z");
    assert.equal(parsed[0].authorName, "maya");
    assert.equal(parsed[0].eventType, "STATUS_CHANGE");

    assert.equal(parsed[1].timestamp, "2026-11-18T14:36:00.000Z");
    assert.equal(parsed[1].authorName, "Priya Nair");

    assert.equal(parsed[2].timestamp, "2026-11-18T15:04:00.000Z");
    assert.equal(parsed[2].eventType, "STATUS_CHANGE");
  });
});
