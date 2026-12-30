import { describe, expect, it } from 'vitest'
import { items, STACK } from '../src/lib/files'
import type { Shell } from '../src/shell/commands'
import { complete, promptOf, run, spans, start } from '../src/shell/shell'
import { at, HOME } from '../src/shell/tree'

const env = { cols: 80, now: new Date(2026, 11, 30, 12, 14, 8) }
/** Types lines one after another and gives back the last output without colours. */
function type(...lines: string[]) {
  let sh: Shell = start()
  let last = run('', sh, env)
  for (const l of lines) sh = (last = run(l, sh, env)).sh
  return { ...last, text: last.out.replace(/\x1b\[[\d;]*m/g, '') }
}
const text = (...lines: string[]) => type(...lines).text

describe('moving around', () => {
  it('lists the same files as Finder', () => {
    expect(text('ls -1').trim().split('\n').sort()).toEqual(items.filter((i) => i.folder === 'home').map((i) => i.name).sort())
    expect(text('ls -1 Experience')).toBe('CSI VIT-AP\nFin Tradify\n')
  })
  it('changes folders and shows them in the prompt', () => {
    expect(promptOf(start())).toBe('harsh@portfolio ~ % ')
    expect(promptOf(type('cd Projects').sh)).toBe('harsh@portfolio Projects % ')
    expect(text('cd Projects/RAG\\ Engine', 'pwd')).toBe(`${HOME}/Projects/RAG Engine\n`)
    expect(text('cd "Projects/CSI Events"', 'cd ../..', 'pwd')).toBe(`${HOME}\n`)
    expect(text('cd /', 'ls')).toContain('Applications')
    expect(text('cd Skills', 'cd', 'pwd')).toBe(`${HOME}\n`)
    expect(text('cd Skills', 'cd ..', 'cd -')).toBe('~/Skills\n')
    expect(type('cd ../../../../..').sh.cwd).toBe('/')
  })
  it('ignores capitals and forgives missing quotes, only when that name exists', () => {
    expect(type('CD projects/rag engine').sh.cwd).toBe(`${HOME}/Projects/RAG Engine`)
    expect(text('cat about me.txt')).toContain('Kumar Harsh Raj')
    expect(type('cd education & awards').sh.cwd).toBe(`${HOME}/Education & Awards`)
    expect(type('projects').sh.cwd).toBe(`${HOME}/Projects`)
    expect(type('..').sh.cwd).toBe('/Users')
  })
  it('explains mistakes the way macOS does', () => {
    expect(text('cd nope')).toBe('cd: no such file or directory: nope\n')
    expect(text('cd Resume.pdf')).toBe('cd: not a directory: Resume.pdf\n')
    expect(text('cat Projects')).toBe('cat: Projects: Is a directory\n')
    expect(text('ls nope')).toBe('ls: nope: No such file or directory\n')
    expect(text('ls -z')).toContain('invalid option -- z')
    expect(text('git status')).toBe('zsh: command not found: git\n')
    expect(text('constructor')).toBe('zsh: command not found: constructor\n')
    expect(text('ls *.exe')).toBe('zsh: no matches found: *.exe\n')
    expect(text('ls |')).toContain('parse error')
    expect(text('| ls')).toContain('parse error')
  })
})

describe('commands', () => {
  it('shows long lists with real sizes', () => {
    const rows = text('ls -l').split('\n')
    expect(rows[0]).toMatch(/^total \d+$/)
    expect(rows.find((r) => r.endsWith('About Me.txt'))).toMatch(new RegExp(`^-rw-r--r-- +1 harsh  staff +${at(HOME, 'About Me.txt')!.entry.size} \\w{3} [ \\d]\\d \\d\\d:\\d\\d About Me.txt$`))
    expect(rows.find((r) => r.endsWith('Projects'))).toMatch(/^drwxr-xr-x/)
    expect(text('ls -a')).toContain('.zshrc')
    expect(text('ls')).not.toContain('.zshrc')
  })
  it('searches, counts and sorts through pipes', () => {
    expect(text('grep -rl Kafka .').trim().split('\n')).toEqual(expect.arrayContaining(['Projects/Patient Management/README.md', 'Skills/Backend.txt', 'Tech Stack.txt']))
    expect(text('grep kafka')).toBe('')
    expect(text('grep -i kafka "Tech Stack.txt"')).toMatch(/^Backend .*Kafka/)
    expect(text('ls Projects | wc -l').trim()).toBe('4')
    expect(text('ls Projects | sort -r | head -1')).toBe('RAG Engine\n')
    expect(text('cat "Tech Stack.txt" | grep -c ","').trim()).toBe('6')
    expect(text('ls | grep C++')).toBe('')
    expect(text('echo b a b | uniq -c')).toBe('   1 b a b\n')
    expect(text('wc -l < "About Me.txt"')).toBe(text('cat "About Me.txt" | wc -l'))
  })
  it('finds files and expands wildcards', () => {
    expect(text('find . -name "*.txt" -type f')).toContain('./Skills/Android.txt')
    expect(text('find . -name *.md | wc -l').trim()).toBe('4')
    expect(text('echo Skills/A*')).toBe('Skills/AI & Search.txt Skills/Android.txt\n')
    expect(text('echo "Skills/A*"')).toBe('Skills/A*\n')
    expect(text('head -n 1 Projects/*/README.md')).toContain('# Patient Management')
  })
  it('chains, repeats and fills in variables', () => {
    expect(text('cd nope && echo yes || echo no')).toContain('no\n')
    expect(text('true; echo $?')).toBe('0\n')
    expect(text('echo "$HOME" \'$HOME\'')).toBe(`${HOME} $HOME\n`)
    expect(text('echo hi', '!!')).toBe('echo hi\nhi\n')
    expect(text('ls', 'pwd', 'history')).toBe('    1  ls\n    2  pwd\n    3  history\n')
  })
  it('never changes a file', () => {
    expect(text('rm Resume.pdf')).toBe('rm: Resume.pdf: Read-only file system\n')
    expect(text('rm -rf /')).toBe('rm: "/" may not be removed\n')
    expect(text('mkdir new')).toBe('mkdir: new: Read-only file system\n')
    expect(text('echo hi > x.txt')).toBe('zsh: read-only file system: x.txt\n')
    expect(text('sudo ls')).toBe('harsh is not in the sudoers file.\n')
  })
  it('tells the time like a Mac', () => {
    expect(text('date')).toMatch(/^Wed Dec 30 12:14:08 \S+ 2026\n$/)
    expect(text('date "+%Y-%m-%d %I:%M %p"')).toBe('2026-12-30 12:14 PM\n')
    expect(text('cal').split('\n').slice(0, 3)).toEqual(['   December 2026', 'Su Mo Tu We Th Fr Sa', '       1  2  3  4  5'])
  })
  it('has help and a manual page for every command', () => {
    expect(text('help')).toContain('ask my AI')
    expect(text('man ls')).toContain('ls [-1AFRadhlpr] [file ...]')
    expect(text('ls --help')).toBe(text('man ls'))
    expect(text('which ls cd ll nope')).toBe('/bin/ls\ncd: shell built-in command\nll: aliased to ls -l\nnope not found\n')
  })
  it('empties the screen', () => expect(type('ls && clear && echo new')).toMatchObject({ cleared: true, out: 'new\n' }))
})

describe('names typed on their own', () => {
  it('answers every name in the tech stack', () => {
    for (const [area, list] of STACK) {
      expect(text(area), area).toMatch(/^SKILL +USED IN\n/)
      for (const skill of list.split(', ')) expect(text(skill), skill).toMatch(/^SKILL +USED IN\n/)
    }
    expect(text('Dev Tools')).toContain('Kubernetes')
    expect(text('Language')).toBe(text('languages'))
    expect(text('ai and search')).toBe(text('AI & Search'))
    expect(text('kafka')).toMatch(/\nApache Kafka +Patient Management\n$/)
    expect(text('java')).not.toContain('JavaScript')
    expect(text('spring').trim().split('\n')).toHaveLength(4)
    expect(text('Backend | wc -l').trim()).toBe('9')
    expect(Math.max(...text('Backend').split('\n').map((r) => r.length))).toBeLessThanOrEqual(80)
    expect(text('rest')).toMatch(/\n {12}Patient Management\n$/)
  })
  it('never cuts a name, however narrow the window is', () => {
    const plain = (cols: number, line: string) => run(line, start(), { ...env, cols }).out.replace(/\x1b\[[\d;]*m/g, '').replace(/\s+/g, ' ')
    for (const [area] of STACK) for (const cols of [20, 39, 44, 60]) expect(plain(cols, area), `${area} ${cols}`).toBe(plain(500, area))
    expect(plain(44, 'help')).toContain('cat "About Me.txt" show what is in a file')
  })
  it('shows files, folders and projects', () => {
    expect(text('about')).toBe(text('cat "About Me.txt"'))
    expect(text('fin tradify')).toBe(text('cat "Experience/Fin Tradify"'))
    expect(type('Projects')).toMatchObject({ text: text('ls Projects'), sh: { cwd: `${HOME}/Projects` } })
    expect(type('rag engine')).toMatchObject({ text: text('cat Projects/RAG\\ Engine/README.md'), sh: { cwd: `${HOME}/Projects/RAG Engine` } })
    expect(type('education').sh.cwd).toBe(`${HOME}/Education & Awards`)
    expect(text('csi')).toBe('Experience/CSI VIT-AP\nProjects/CSI Events\nProjects/CSI Events App\n')
    expect(text('github')).toBe('https://github.com/Harsh181507\n')
    expect(type('resume').acts).toEqual([{ open: { href: '/Resume.pdf' } }])
    expect(type('contact').acts).toEqual([{ open: { app: 'contact' } }])
    expect(type('rag engine', 'system design').acts).toEqual([{ open: { picture: 'rag-engine' } }])
  })
  it('leaves real programs alone', () => {
    for (const line of ['git status', 'python --version', 'code .', 'and', '&', 'vim']) expect(text(line), line).toContain('command not found')
    expect(text('..')).toBe('')
  })
})

describe('things only the page can do', () => {
  it('opens windows, links and pictures', () => {
    expect(type('open .').acts).toEqual([{ open: { place: 'home' } }])
    expect(type('open Projects/RAG\\ Engine').acts).toEqual([{ open: { place: 'projects', pick: 'rag-engine' } }])
    expect(type('open Resume.pdf').acts).toEqual([{ open: { href: '/Resume.pdf' } }])
    expect(type('open "Projects/RAG Engine/System Design.mmd"').acts).toEqual([{ open: { picture: 'rag-engine' } }])
    expect(type('open -a Photos').acts).toEqual([{ open: { app: 'gallery' } }])
    expect(type('open "/Applications/Ask Me.app"').acts).toEqual([{ open: { app: 'ask' } }])
    expect(type('open https://github.com').acts).toEqual([{ open: { href: 'https://github.com' } }])
  })
  it('refuses links that are not web pages', () => {
    expect(type('open javascript:alert(1)')).toMatchObject({ acts: [], text: `The file ${HOME}/javascript:alert(1) does not exist.\n` })
  })
  it('passes questions on as typed', () => {
    expect(type("ask what's your stack? (short)").acts).toEqual([{ ask: "what's your stack? (short)" }])
    expect(type('ask "who are you?"').acts).toEqual([{ ask: 'who are you?' }])
    expect(type('cd Projects && ask which was hardest').acts).toEqual([{ ask: 'which was hardest' }])
    expect(type('say hello there').acts).toEqual([{ say: 'hello there' }])
    expect(text('what is your name')).toContain('ask what is your name')
  })
})

describe('the Tab key', () => {
  const tab = (line: string, ...before: string[]) => {
    const c = complete(line, type(...before).sh)
    return c.names.length === 1 ? line.slice(0, c.from) + c.inserts[0] : c.names
  }
  it('finishes commands, files and folders', () => {
    expect(tab('hos')).toBe('hostname ')
    expect(tab('cat ab')).toBe('cat About\\ Me.txt ')
    expect(tab('cat "ab')).toBe('cat "About Me.txt" ')
    expect(tab('cd ed')).toBe('cd Education\\ \\&\\ Awards/')
    expect(tab('cat Projects/r')).toBe('cat Projects/RAG\\ Engine/')
    expect(tab('ls && cat ~/res')).toBe('ls && cat ~/Resume.pdf ')
    expect(tab('man gre')).toBe('man grep ')
    expect(tab('back')).toBe('Backend ')
    expect(tab('ls && dev t')).toBe('ls && Dev Tools ')
  })
  it('offers a choice when several fit', () => {
    expect(tab('cat Projects/CSI')).toEqual(['CSI Events/', 'CSI Events App/'])
    expect(complete('cat Projects/C', start()).common).toBe('Projects/CSI\\ Events')
    expect(tab('cd ')).toEqual(['Education & Awards/', 'Experience/', 'Projects/', 'Skills/'])
    expect(tab('cat zzz')).toEqual([])
  })
})

it('turns colour codes into styled pieces', () => {
  expect(spans('a\x1b[1;34mb\x1b[0mc')).toEqual([{ text: 'a' }, { text: 'b', bold: true, color: '#6cb2ff' }, { text: 'c' }])
})
