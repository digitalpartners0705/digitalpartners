function MentorCard({ person, className = '', style }) {
  return (
    <article
      className={`mentor-card group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-slate-200/90 bg-white shadow-[0_12px_32px_rgba(16,32,60,0.07)] transition duration-300 hover:shadow-[0_22px_44px_rgba(16,32,60,0.14)] ${className}`}
      style={style}
    >
      <div className={`h-1.5 bg-gradient-to-r ${person.tone}`} />
      <div className="relative aspect-[4/5] overflow-hidden bg-slate-200 sm:aspect-[5/6]">
        {person.photo ? (
          <img
            src={person.photo}
            alt={person.name}
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${person.photoPosition || 'object-top'}`}
            loading="lazy"
          />
        ) : (
          <span className={`flex h-full items-center justify-center bg-gradient-to-br text-3xl font-extrabold text-white ${person.tone}`}>
            {person.initials}
          </span>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10203c]/35 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#10203c] shadow-sm">
          {person.chip}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-[Plus_Jakarta_Sans,Inter,sans-serif] text-lg font-extrabold tracking-tight text-[#10203c]">
          {person.name}
        </h3>
        <p className="mt-1 text-sm font-semibold leading-5 text-[#c48a09]">{person.title}</p>
        {person.stat ? (
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#10203c]">{person.stat}</p>
        ) : null}
        <p className="mt-3 text-sm leading-6 text-slate-600">{person.focus}</p>
        {person.highlights?.length ? (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {person.highlights.map((item) => (
              <li
                key={item}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#10203c]"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  )
}

export default MentorCard
