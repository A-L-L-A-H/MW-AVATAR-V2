import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMailtoBrief,
  generateMikrotikScript,
  RADAR_SCENARIO_PRESETS,
  resolveContactTopic,
  validateRadarDaemonUrl,
} from './workshop-utils'
import { parseMikrotikLines } from './radar-engine'

test('resolveContactTopic maps exact and cross-locale query params safely', () => {
  const enTopics = ['Products', 'RADAR × E-ISP', 'CALO AI Router', 'Networking', 'Hosting', 'Software development', 'Automation', 'Maintenance', 'Other']
  const idTopics = ['Produk', 'RADAR × E-ISP', 'CALO AI Router', 'Jaringan', 'Hosting', 'Pengembangan perangkat lunak', 'Otomasi', 'Pemeliharaan', 'Lainnya']

  assert.equal(resolveContactTopic('Products', enTopics, 'Other'), 'Products')
  assert.equal(resolveContactTopic('e-isp', idTopics, 'Lainnya'), 'RADAR × E-ISP')
  assert.equal(resolveContactTopic('billing', enTopics, 'Other'), 'RADAR × E-ISP')
  assert.equal(resolveContactTopic('calo', idTopics, 'Lainnya'), 'CALO AI Router')
  assert.equal(resolveContactTopic('joki', enTopics, 'Other'), 'CALO AI Router')
  assert.equal(resolveContactTopic('radar', idTopics, 'Lainnya'), 'Produk')
  assert.equal(resolveContactTopic('connect', idTopics, 'Lainnya'), 'Jaringan')
  assert.equal(resolveContactTopic('unknown-value', enTopics, 'Other'), 'Other')
  assert.equal(resolveContactTopic(null, idTopics, 'Lainnya'), 'Lainnya')
})

test('buildMailtoBrief formats encoded subject, body, and plain-text copy cleanly', () => {
  const out = buildMailtoBrief({
    email: 'hello@avatar.net.id',
    name: 'Raka',
    fromEmail: 'raka@studio.id',
    topic: 'Produk',
    message: 'Mau coba RADAR di RB5009 studio.',
    locale: 'id',
  })

  assert.match(out.mailtoUrl, /^mailto:hello%40avatar\.net\.id\?subject=/)
  assert.match(out.mailtoUrl, /&body=/)
  assert.equal(out.subject, '[AVATAR / Produk] Raka')
  assert.match(out.plainText, /Mau coba RADAR di RB5009 studio\./)
})

test('generateMikrotikScript sanitizes host/port/identity and emits valid RouterOS rules', () => {
  const script = generateMikrotikScript({
    targetHost: '192.168.88.10; /system reboot',
    syslogPort: 5514,
    routerIdentity: 'rb5009 studio\n/quit',
    includeDhcp: true,
  })

  assert.ok(!script.includes(';'))
  assert.ok(!script.includes('/system reboot'))
  assert.match(script, /remote=192\.168\.88\.10/)
  assert.match(script, /remote-port=5514/)
  assert.match(script, /topics=dns,!packet/)
  assert.match(script, /topics=dhcp,info/)
})

test('all RADAR_SCENARIO_PRESETS parse cleanly with zero skipped lines', () => {
  for (const preset of RADAR_SCENARIO_PRESETS) {
    const parsed = parseMikrotikLines(preset.rawLog, preset.router, new Date('2026-12-01T10:00:00Z'))
    assert.equal(parsed.skipped, 0, `Preset ${preset.id} had skipped lines`)
    assert.ok(parsed.devices.length >= 2, `Preset ${preset.id} should contain devices`)
    assert.ok(parsed.observations.length >= 5, `Preset ${preset.id} should contain observations`)
  }
})

test('validateRadarDaemonUrl blocks metadata SSRF targets and accepts valid daemon origins', () => {
  assert.equal(validateRadarDaemonUrl('http://127.0.0.1:8787/api/v1'), 'http://127.0.0.1:8787')
  assert.equal(validateRadarDaemonUrl('https://radar.internal.example:9443'), 'https://radar.internal.example:9443')
  assert.equal(validateRadarDaemonUrl('http://169.254.169.254/latest/meta-data'), null)
  assert.equal(validateRadarDaemonUrl('http://metadata.google.internal'), null)
  assert.equal(validateRadarDaemonUrl('http://user:pass@127.0.0.1:8787'), null)
  assert.equal(validateRadarDaemonUrl('ftp://127.0.0.1:8787'), null)
})
