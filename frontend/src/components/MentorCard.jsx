function MentorCard({ person, className = '', style }) {
  return (
    <article
      className={`mentor-card group h-full overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-white shadow-[0_12px_32px_rgba(16,32,60,0.07)] transition duration-300 hover:shadow-[0_24px_48px_rgba(16,32,60,0.14)] ${className}`}
      style={style}
    >
      <div className="grid h-full md:grid-cols-[12.25rem_minmax(0,1fr)]">
        <div className="relative min-h-[260px] overflow-hidden bg-slate-200 md:min-h-full">
          {person.photo ? (
            <img
              src={person.photo}
              alt={person.name}
              className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 ${person.photoPosition || 'object-top'}`}
              loading="lazy"
            />
          ) : (
            <span className={`flex h-full min-h-[260px] items-center justify-center bg-gradient-to-br text-3xl font-extrabold text-white ${person.tone}`}>
              {person.initials}
            </span>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10203c]/35 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#10203c]/10" />
          <span className="absolute left-4 top-4 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#10203c] shadow-sm">
            {person.chip}
          </span>
        </div>

        <div className="flex flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            {person.stat ? (
              <span className="rounded-full bg-[#10203c] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-gold-300">
                {person.stat}
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 font-[Plus_Jakarta_Sans,Inter,sans-serif] text-xl font-extrabold tracking-tight text-[#10203c] sm:text-2xl">
            {person.name}
          </h3>
          <p className="mt-1 text-sm font-semibold leading-6 text-[#c48a09]">{person.title}</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">{person.focus}</p>

          {person.highlights?.length ? (
            <div className="mt-4">
              {person.highlightsTitle ? (
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{person.highlightsTitle}</p>
              ) : null}
              <ul className={`flex flex-wrap gap-2 ${person.highlightsTitle ? 'mt-2.5' : ''}`}>
                {person.highlights.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium leading-5 text-[#10203c]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {person.extras?.length ? (
            <div className="mt-4">
              {person.extrasTitle ? (
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{person.extrasTitle}</p>
              ) : null}
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {person.extras.map((item) => (
                  <li
                    key={item}
                    className="rounded-xl bg-[#10203c]/[0.04] px-3 py-2 text-xs font-semibold leading-5 text-[#10203c]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export default MentorCard
