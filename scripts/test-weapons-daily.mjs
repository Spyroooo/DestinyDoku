import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const compile = (name) => ts.transpileModule(readFileSync(new URL(`../src/games/weapons/${name}.ts`, import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const url = (source) => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
const logicUrl = url(compile('logic'))
const logic = await import(logicUrl)
const daily = await import(url(compile('daily').replace("'../../daily-reset.ts'", JSON.stringify(new URL('../src/daily-reset.ts', import.meta.url).href)).replace(/from ['"]\.\/logic['"]/g, `from '${logicUrl}'`)))
const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/destiny2/${name}.json`, import.meta.url), 'utf8'))
const pool = read('weapons'), releases = read('releases'), signature = logic.catalogSignature(pool, releases)

test('daily calendar changes at 17:00 UTC, including both Zurich clock changes', () => {
  const zurichHour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23',
  })
  for (const [day, previousDay, localHour] of [
    ['2026-01-01', '2025-12-31', '18'],
    ['2026-03-28', '2026-03-27', '18'],
    ['2026-03-29', '2026-03-28', '19'],
    ['2026-10-24', '2026-10-23', '19'],
    ['2026-10-25', '2026-10-24', '18'],
  ]) {
    const reset = Date.parse(`${day}T17:00:00Z`)
    assert.equal(daily.dailyDate(reset - 1), previousDay)
    assert.equal(daily.dailyDate(reset), day)
    assert.equal(daily.nextDailyReset(previousDay), reset)
    assert.equal(daily.nextDailyReset(day) - reset, 24 * 60 * 60 * 1000)
    assert.equal(zurichHour.format(reset), localHour)
  }
})

test('daily answers are deterministic across catalogue order and exclude Unreleased entries', () => {
  const answers = new Set()
  for (let day = 1; day <= 30; day++) {
    const date = `2026-11-${String(day).padStart(2, '0')}`
    const round = daily.createDailyRound(date, pool)
    assert.deepEqual(round, daily.createDailyRound(date, [...pool].reverse()))
    assert(logic.canBeAnswer(pool.find((weapon) => weapon.id === round.answerId)))
    assert.deepEqual(round.guessIds, [])
    answers.add(round.answerId)
  }
  assert(answers.size > 1)
  assert.throws(() => daily.createDailyRound('2026-02-30', pool))
  assert.throws(() => daily.createDailyRound('2026-11-11', pool.filter((weapon) => !logic.canBeAnswer(weapon))))
})

test('development daily resets exclude the previous answer and Unreleased weapons', () => {
  const previous = pool.find(logic.canBeAnswer).id
  for (const random of [0, 0.5, 0.999999, 1]) {
    const round = daily.createDevelopmentDailyRound(pool, previous, () => random)
    assert.notEqual(round.answerId, previous)
    assert(logic.canBeAnswer(pool.find((weapon) => weapon.id === round.answerId)))
    assert.deepEqual(round.guessIds, [])
  }
})

test('daily progress and wins restore only for the correct date, answer and dataset', () => {
  const date = '2026-11-11', round = daily.createDailyRound(date, pool)
  const won = logic.submitGuess(round, round.answerId, pool)
  const save = (value, dayKey = date) => JSON.stringify({ version: 1, signature, round: value, dayKey })
  assert.deepEqual(daily.restoreDailyRound(save(round), pool, signature, date), round)
  assert.deepEqual(daily.restoreDailyRound(save(won), pool, signature, date), won)
  assert.equal(daily.restoreDailyRound(save(won), pool, signature, '2026-11-12'), null)
  assert.equal(daily.restoreDailyRound(save(round), pool, 'changed-catalogue', date), null)
  const other = pool.find((weapon) => logic.canBeAnswer(weapon) && weapon.id !== round.answerId)
  assert.equal(daily.restoreDailyRound(save({ answerId: other.id, guessIds: [] }), pool, signature, date), null)
  const practice = JSON.stringify({ version: 1, signature, round: won })
  assert.deepEqual(logic.restoreRound(practice, pool, signature), won)
  assert.equal(daily.restoreDailyRound(practice, pool, signature, date), null)
  assert.notEqual(daily.dailyStorageKey(date), daily.PRACTICE_STORAGE_KEY)
  assert.notEqual(daily.dailyStorageKey(date), daily.dailyStorageKey('2026-11-12'))
  assert.deepEqual(daily.createDailyRound('2026-11-12', pool).guessIds, [])
})

test('daily share results identify the date and mode while practice sharing stays separate', () => {
  const date = '2026-11-11', round = daily.createDailyRound(date, pool)
  const won = logic.submitGuess(round, round.answerId, pool)
  const text = logic.buildShareText(won, pool, releases, { mode: 'daily', dayKey: date })
  assert(text.includes(`Daily ${date}`))
  assert(text.endsWith('https://destinydoku.com/weapons/daily'))
  assert(!text.includes(pool.find((weapon) => weapon.id === won.answerId).name))
  assert(logic.buildShareText(won, pool, releases).includes('Practice'))
  assert(logic.buildShareText(won, pool, releases).endsWith('https://destinydoku.com/weapons'))
  assert.equal(logic.buildShareText(round, pool, releases, { mode: 'daily', dayKey: date }), '')
  assert.equal(daily.resetCountdown(25 * 60 * 60 * 1000), '25:00:00')
  assert.equal(daily.resetCountdown(-1), '00:00:00')
})
