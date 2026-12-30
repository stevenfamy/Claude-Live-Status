// The folder the session works in: its branch, whether it is a worktree, and what is not committed yet. Git is only read.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Repo } from '../types'
import { AMBER, GREEN, HEAD_H, PAD, RED, fit, slab, svg, text } from './draw'
import type { Pair } from './draw'
import { tr } from './lang'

const repo = atom({ plugin: 'live-status', key: 'repo' } as const, null as Repo | null)

const nameIn = (path: string): string => path.split(/[\\/]/).filter(Boolean).at(-1) ?? path

/** What `git rev-parse` and `git status --porcelain=v2` say, as one. */
export const repoIn = (places: string, status: string): Repo | null => {
  const [path, own, common] = places.split(/\r?\n/)
  if (!path || !own || !common) return null
  const git = { branch: '', ahead: 0, behind: 0, changed: 0, fresh: 0, gone: 0, conflicts: 0 }
  let commit = ''
  for (const line of status.split(/\r?\n/)) {
    const [mark, what = '', value = '', more = ''] = line.split(' ')
    if (what === 'branch.oid') commit = value.slice(0, 7)
    else if (what === 'branch.head') git.branch = value
    else if (what === 'branch.ab') [git.ahead, git.behind] = [Math.abs(Number(value)), Math.abs(Number(more))]
    else if (mark === '?') git.fresh++
    else if (mark === 'u') git.conflicts++
    else if (mark === '1' || mark === '2') git[what.includes('D') ? 'gone' : what.includes('A') ? 'fresh' : 'changed']++
  }
  if (git.branch === '(detached)') git.branch = tr(`none, at ${commit}`, `keiner, bei ${commit}`)
  // A worktree of its own has its data within those of the main folder.
  return { path, git: { ...git, ...(own !== common && { main: nameIn(common.replace(/[\\/]\.git$/, '')) }) } }
}

let isReading = false
/** Asks Git anew; a call while one is under way is left out, the next one is never far. */
export async function readRepo($: EngineInterface): Promise<void> {
  if (isReading) return
  isReading = true
  try {
    const cwd = await $.session.cwd()
    // Without the lock, Git keeps out of the way of a commit made at the same time.
    const init = { cwd, timeoutMs: 10_000, env: { GIT_OPTIONAL_LOCKS: '0' } }
    const places = await $.process.run(['git', 'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-dir', '--git-common-dir'], init)
    const next = places.exitCode !== 0 ? { path: cwd } : repoIn(places.stdout, (await $.process.run(['git', 'status', '--porcelain=v2', '--branch', '--untracked-files=normal'], init)).stdout)
    if (JSON.stringify(next) !== JSON.stringify(await read($, repo))) await update($, repo, () => next)
  } catch (error) {
    $.ui.log(`Folder: ${error instanceof Error ? error.message : String(error)}`, { to: 'debug' })
  } finally {
    isReading = false
  }
}

export async function repoNow($: EngineInterface): Promise<Repo | null> {
  return await read($, repo)
}

export type RepoLine = { name: string; value: string; cls: 't' | 'm' | 'ok' | 'open' | 'bad' }
export const REPO_COLOR = { ok: GREEN, open: AMBER, bad: RED } satisfies Record<string, Pair>

export const repoName = (r: Repo): string => nameIn(r.path)

/** The lines beneath the folder's name. */
export const repoLines = ({ git: g }: Repo): RepoLine[] => {
  if (!g) return [{ name: 'Git', value: tr('No Git repository', 'Kein Git-Repository'), cls: 'm' }]
  const open = [
    g.conflicts && tr(`${g.conflicts} ${g.conflicts > 1 ? 'conflicts' : 'conflict'}`, `${g.conflicts} ${g.conflicts > 1 ? 'Konflikte' : 'Konflikt'}`),
    g.changed && tr(`${g.changed} edited`, `${g.changed} geändert`),
    g.fresh && tr(`${g.fresh} new`, `${g.fresh} neu`),
    g.gone && tr(`${g.gone} deleted`, `${g.gone} gelöscht`),
  ].filter(Boolean)
  return [
    { name: 'Branch', value: [g.branch, g.ahead && `↑${g.ahead}`, g.behind && `↓${g.behind}`].filter(Boolean).join(' '), cls: 't' },
    { name: 'Worktree', value: g.main ? tr(`linked to ${g.main}`, `gehört zu ${g.main}`) : tr('main folder', 'Hauptordner'), cls: g.main ? 't' : 'm' },
    { name: tr('Changes', 'Offen'), value: open.join(', ') || tr('all committed', 'alles committet'), cls: g.conflicts ? 'bad' : open.length ? 'open' : 'ok' },
  ]
}

const LINE_H = 18
const VALUE_X = PAD + 62
export const repoHeight = (r: Repo): number => HEAD_H + repoLines(r).length * LINE_H + 8
export const repoAlt = (r: Repo): string => `${tr('Folder', 'Ordner')}: ${r.path}. ${repoLines(r).map(l => `${l.name}: ${l.value}`).join('. ')}`

export const repoSvg = (W: number, r: Repo): string =>
  svg(
    W,
    repoHeight(r),
    REPO_COLOR,
    `${slab(W, repoHeight(r), { top: true, bottom: true })}${text(PAD, 24, fit(repoName(r), 15.75, W - 2 * PAD), { size: 15, weight: 600 })}
${repoLines(r)
  .map((l, i) => {
    const y = HEAD_H + 13 + i * LINE_H
    return `${text(PAD, y, l.name, { size: 12, cls: 'm' })}${text(VALUE_X, y, fit(l.value, 13, W - PAD - VALUE_X), { size: 12, weight: l.cls === 'm' ? 400 : 600, cls: l.cls })}`
  })
  .join('')}`,
  )
