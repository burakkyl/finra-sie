#!/usr/bin/env node
// App Store Connect helpers for the iOS upload workflow.
//
// Usage:
//   node scripts/ios/app-store-connect.mjs next-build-number
//   node scripts/ios/app-store-connect.mjs wait-for-build <build-number>
//
// Required environment:
//   APPLE_API_KEY_ID      App Store Connect API key ID
//   APPLE_API_ISSUER_ID   App Store Connect API issuer ID
//   APPLE_API_KEY_PATH    Path to the downloaded AuthKey_<KEYID>.p8 private key
//
// Optional environment:
//   APPLE_BUNDLE_ID         Bundle ID to look up (default: com.burakkyl.sieprep)
//   APPLE_API_BASE_URL      API base URL (default: https://api.appstoreconnect.apple.com)
//   CURRENT_BUILD_NUMBER    Build number in the Xcode project (default: 1)
//   ASC_POLL_INTERVAL_MS    wait-for-build polling interval (default: 30000)
//   ASC_WAIT_TIMEOUT_MS     wait-for-build timeout (default: 1800000)
//
// next-build-number prints the CFBundleVersion to archive: one above the
// highest build already uploaded for the app, or the project value when
// nothing has been uploaded yet. wait-for-build polls until Apple finishes
// processing an uploaded build and prints its final processing state.
// Progress messages go to stderr so stdout only carries the result.

import { createPrivateKey, sign } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const log = (message) => console.error(`[app-store-connect] ${message}`)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const base64url = (value) => Buffer.from(value).toString('base64url')

function requireEnv(name) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required environment variable ${name}.`)
  }
  return value
}

function getConfig() {
  const baseUrl = process.env.APPLE_API_BASE_URL?.trim() || 'https://api.appstoreconnect.apple.com'
  return {
    keyId: requireEnv('APPLE_API_KEY_ID'),
    issuerId: requireEnv('APPLE_API_ISSUER_ID'),
    keyPath: requireEnv('APPLE_API_KEY_PATH'),
    bundleId: process.env.APPLE_BUNDLE_ID?.trim() || 'com.burakkyl.sieprep',
    baseUrl: baseUrl.replace(/\/+$/, ''),
  }
}

// App Store Connect expects a short-lived ES256 JWT signed with the .p8 key.
async function createToken(config) {
  const key = createPrivateKey(await readFile(config.keyPath, 'utf8'))
  const issuedAt = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: config.keyId, typ: 'JWT' }))
  const payload = base64url(
    JSON.stringify({
      iss: config.issuerId,
      iat: issuedAt,
      exp: issuedAt + 20 * 60,
      aud: 'appstoreconnect-v1',
    }),
  )
  const signature = sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' })
  return `${header}.${payload}.${base64url(signature)}`
}

async function apiGet(config, path) {
  const url = path.startsWith('http') ? path : `${config.baseUrl}${path}`
  const maxAttempts = 4
  for (let attempt = 1; ; attempt += 1) {
    let response
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${await createToken(config)}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(30000),
      })
    } catch (error) {
      if (attempt >= maxAttempts) {
        throw new Error(`Request to ${url} failed: ${error.message}`)
      }
      log(`Request failed (${error.message}); retrying (${attempt}/${maxAttempts - 1}).`)
      await sleep(2000 * attempt)
      continue
    }

    if (response.ok) {
      return response.json()
    }

    const body = await response.text()
    const retryable = response.status === 429 || response.status >= 500
    if (!retryable || attempt >= maxAttempts) {
      throw new Error(`App Store Connect API returned ${response.status} for ${url}: ${body.slice(0, 600)}`)
    }
    log(`Received HTTP ${response.status}; retrying (${attempt}/${maxAttempts - 1}).`)
    await sleep(2000 * attempt)
  }
}

async function findAppId(config) {
  const query = new URLSearchParams({ 'filter[bundleId]': config.bundleId, 'fields[apps]': 'bundleId', limit: '1' })
  const response = await apiGet(config, `/v1/apps?${query}`)
  const app = response.data?.[0]
  if (!app) {
    throw new Error(
      `App Store Connect has no app with bundle ID ${config.bundleId}. ` +
        'Create the app record (App Store Connect > Apps > +) before uploading.',
    )
  }
  return app.id
}

// CFBundleVersion: one to three period-separated integers.
function parseVersion(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+(\.\d+){0,2}$/.test(text)) {
    return null
  }
  return text.split('.').map(Number)
}

function compareVersions(left, right) {
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0)
    if (difference !== 0) {
      return difference
    }
  }
  return 0
}

function incrementVersion(parts) {
  const next = [...parts]
  next[next.length - 1] += 1
  return next
}

async function nextBuildNumber(config) {
  const projectVersion = parseVersion(process.env.CURRENT_BUILD_NUMBER || '1')
  if (!projectVersion) {
    throw new Error(
      `CURRENT_BUILD_NUMBER must be a CFBundleVersion such as 1 or 1.0.0 (got "${process.env.CURRENT_BUILD_NUMBER}").`,
    )
  }

  const appId = await findAppId(config)
  let latest = null
  let path = `/v1/builds?${new URLSearchParams({ 'filter[app]': appId, 'fields[builds]': 'version', limit: '200' })}`
  for (let page = 1; page <= 20 && path; page += 1) {
    const response = await apiGet(config, path)
    for (const build of response.data ?? []) {
      const version = parseVersion(build.attributes?.version)
      if (version && (!latest || compareVersions(version, latest) > 0)) {
        latest = version
      }
    }
    path = response.links?.next ?? null
  }

  if (!latest) {
    log(`No builds are uploaded for ${config.bundleId}; using the project build number.`)
    return projectVersion.join('.')
  }

  const next = incrementVersion(latest)
  const chosen = compareVersions(next, projectVersion) >= 0 ? next : projectVersion
  log(`App Store Connect already holds builds up to ${latest.join('.')}; using ${chosen.join('.')}.`)
  return chosen.join('.')
}

async function waitForBuild(config, buildNumber) {
  const requested = String(buildNumber ?? '').trim()
  if (!parseVersion(requested)) {
    throw new Error(`Invalid build number "${buildNumber}".`)
  }

  const appId = await findAppId(config)
  const interval = Number(process.env.ASC_POLL_INTERVAL_MS || 30000)
  const timeout = Number(process.env.ASC_WAIT_TIMEOUT_MS || 1800000)
  const deadline = Date.now() + timeout
  const query = new URLSearchParams({
    'filter[app]': appId,
    'filter[version]': requested,
    'fields[builds]': 'version,processingState',
    limit: '1',
  })

  let state = 'PROCESSING'
  for (;;) {
    const response = await apiGet(config, `/v1/builds?${query}`)
    const build = response.data?.[0]
    state = build?.attributes?.processingState ?? 'PROCESSING'

    if (state === 'VALID') {
      log(`Build ${requested} finished processing and is available in TestFlight.`)
      return state
    }
    if (state === 'FAILED' || state === 'INVALID') {
      throw new Error(
        `App Store Connect could not process build ${requested} (processingState: ${state}). ` +
          'Open the build in App Store Connect or check the App Store Connect email for the reason.',
      )
    }
    if (Date.now() >= deadline) {
      log(`Build ${requested} is still ${state} after ${Math.round(timeout / 1000)}s; check App Store Connect.`)
      return state
    }

    log(build ? `Build ${requested} is ${state}; waiting ${Math.round(interval / 1000)}s.` : `Build ${requested} is not visible yet; waiting ${Math.round(interval / 1000)}s.`)
    await sleep(interval)
  }
}

async function main() {
  const [command, argument] = process.argv.slice(2)
  const config = getConfig()

  if (command === 'next-build-number') {
    console.log(await nextBuildNumber(config))
    return
  }
  if (command === 'wait-for-build') {
    if (!argument) {
      throw new Error('Usage: app-store-connect.mjs wait-for-build <build-number>')
    }
    console.log(await waitForBuild(config, argument))
    return
  }
  throw new Error('Usage: app-store-connect.mjs <next-build-number | wait-for-build <build-number>>')
}

main().catch((error) => {
  console.error(`[app-store-connect] ${error.message}`)
  process.exitCode = 1
})
