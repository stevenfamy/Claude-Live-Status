// The folder the session works in: its branch, whether it is a worktree, and what is not committed yet. Git is only read.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Repo } from '../types'
import { AMBER, GREEN, HEAD_H, PAD, RED, cardHead, fit, slab, svg, text, widthOf } from './draw'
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
  if (git.branch === '(detached)') git.branch = tr(`no branch, at ${commit}`, `kein Branch, bei ${commit}`)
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

export const REPO_COLOR = { m: ['#8b8983', '#8a8882'], ok: GREEN, open: AMBER, bad: RED } satisfies Record<string, Pair>
export type RepoRow = { name: string; state: string; cls: keyof typeof REPO_COLOR; branch: string; tree: string }

/** The folder and how it stands, then its branch; a worktree is named only where it is one. */
export const repoRow = ({ path, git: g }: Repo): RepoRow => {
  const name = nameIn(path)
  if (!g) return { name, state: tr('no Git', 'kein Git'), cls: 'm', branch: '', tree: '' }
  const open = g.changed + g.fresh + g.gone
  return {
    name,
    ...(g.conflicts
      ? { state: g.conflicts > 1 ? tr(`${g.conflicts} conflicts`, `${g.conflicts} Konflikte`) : tr('1 conflict', '1 Konflikt'), cls: 'bad' }
      : open
        ? { state: open > 1 ? tr(`${open} changes`, `${open} Änderungen`) : tr('1 change', '1 Änderung'), cls: 'open' }
        : { state: tr('clean', 'sauber'), cls: 'ok' }),
    branch: [g.branch, g.ahead && `↑${g.ahead}`, g.behind && `↓${g.behind}`].filter(Boolean).join(' '),
    tree: g.main ? tr(`worktree of ${g.main}`, `Worktree von ${g.main}`) : '',
  }
}

export const repoHeight = (r: Repo): number => HEAD_H + (r.git ? 20 : 4)
export const repoAlt = (r: Repo): string => {
  const { state, branch, tree } = repoRow(r)
  return `${tr('Folder', 'Ordner')}: ${[r.path, branch, tree, state].filter(Boolean).join(', ')}`
}

export const repoSvg = (W: number, r: Repo): string => {
  const { name, state, cls, branch, tree } = repoRow(r)
  const room = W - 2 * PAD
  // The branch gives way first, down to half of the line.
  const beside = tree && fit(`  ·  ${tree}`, 12.5, room / 2)
  return svg(
    W,
    repoHeight(r),
    REPO_COLOR,
    `${slab(W, repoHeight(r), { top: true, bottom: true })}${cardHead(W - PAD, fit(name, 15.75, room - widthOf(state, 13) - 12), '', '', '')}${text(W - PAD, 24, state, { size: 12.5, weight: 600, cls, end: true })}
${branch && text(PAD, 42, fit(branch, 12.5, room - widthOf(beside, 12.5)) + beside, { size: 12, cls: 's' })}`,
  )
}
