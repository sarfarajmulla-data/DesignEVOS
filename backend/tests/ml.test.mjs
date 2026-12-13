import assert from "node:assert/strict"
import test from "node:test"

import { fetchMl, mlUpstreamPath } from "../connectors/ml.mjs"

const reply = (status, body) => async () => ({
  ok: status < 400,
  status,
  json: async () => body,
})

test("only known read-only routes are forwarded", () => {
  assert.equal(mlUpstreamPath("health"), "/health")
  assert.equal(mlUpstreamPath("replay/mpev:A3"), "/v1/replay/mpev:A3")
  assert.equal(mlUpstreamPath("stations"), "/v1/stations")
  for (const bad of ["forecast/station", "../docs", "stations/a/b", "predict"])
    assert.equal(mlUpstreamPath(bad), null)
})

test("upstream errors keep their code", async () => {
  const result = await fetchMl(
    "replay/x",
    "",
    reply(503, { detail: { code: "replay_unavailable", message: "Train first" } }),
  )
  assert.equal(result.status, 503)
  assert.equal(result.body.error.code, "replay_unavailable")
})

test("an unreachable service is reported, not faked", async () => {
  const result = await fetchMl("model", "", async () => {
    throw new Error("ECONNREFUSED")
  })
  assert.equal(result.status, 502)
  assert.equal(result.body.error.code, "ML_UNAVAILABLE")
})
