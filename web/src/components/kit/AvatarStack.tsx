/** Overlapping initials for the people around a patient. Initials only, never photos. */
export function AvatarStack({ people, max = 4 }: { people: { name: string; role?: string }[]; max?: number }) {
  const shown = people.slice(0, max), rest = people.length - shown.length
  const init = (n: string) => n.split(/[\s·]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
  return (
    <ul className="m-0 flex list-none items-center p-0" aria-label={people.map(p => p.role ? `${p.name} (${p.role})` : p.name).join(', ')}>
      {shown.map((p, i) => (
        <li key={i} title={p.role ? `${p.name} · ${p.role}` : p.name}
          className={`-ml-2 grid h-9 w-9 place-items-center rounded-full border-2 border-surface text-xs font-bold first:ml-0 ${i % 3 === 2 ? 'bg-amber text-[#173f36]' : i % 3 === 1 ? 'bg-teal-soft text-teal' : 'bg-teal text-white'}`}>
          {init(p.name)}
        </li>
      ))}
      {rest > 0 ? <li className="-ml-2 grid h-9 w-9 place-items-center rounded-full border-2 border-surface bg-canvas text-xs font-semibold text-ink-soft">+{rest}</li> : null}
    </ul>
  )
}
