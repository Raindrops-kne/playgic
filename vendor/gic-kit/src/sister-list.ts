export interface SisterListStyle {
  articleClass: string;
  wrapHeading: boolean;
  titleClass: string;
  descriptionClass: string;
  listClass: string;
  nameClass: string;
  noteClass: string;
  hereClass: string;
  linkClass: string;
}

export const SISTER_LIST_PRESETS = {
  playgic: {
    articleClass: 'mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6',
    wrapHeading: true,
    titleClass: 'text-3xl font-bold tracking-tight text-slate-900',
    descriptionClass: 'mt-4 leading-relaxed text-slate-600',
    listClass: 'divide-y divide-slate-200 border-y border-slate-200',
    nameClass: 'text-base text-slate-900',
    noteClass: 'mt-1 text-sm text-slate-500',
    hereClass: 'mt-2 text-sm text-slate-400',
    linkClass: 'mt-2 inline-block text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline',
  },
  knowgic: {
    articleClass: 'mx-auto w-full max-w-3xl px-5 pb-24 pt-16 sm:px-8 sm:pt-24',
    wrapHeading: false,
    titleClass: 'font-serif text-4xl text-ink',
    descriptionClass: 'mt-6 text-sm leading-8 text-stone-600',
    listClass: 'mt-10 divide-y divide-stone-200 border-y border-stone-200',
    nameClass: 'font-serif text-lg text-ink',
    noteClass: 'mt-1 text-sm text-stone-500',
    hereClass: 'mt-2 text-sm text-stone-400',
    linkClass: 'mt-2 inline-block text-sm text-stone-600 hover:text-ink',
  },
  bodic: {
    articleClass: 'mx-auto my-8 w-full max-w-3xl rounded-2xl border border-slate-200/80 bg-white px-5 py-8 shadow-sm sm:my-12 sm:px-8',
    wrapHeading: false,
    titleClass: 'text-2xl font-bold text-slate-900 sm:text-3xl',
    descriptionClass: 'mt-4 text-sm leading-7 text-slate-600',
    listClass: 'mt-8 divide-y divide-slate-200 border-y border-slate-200',
    nameClass: 'text-base font-medium text-slate-900',
    noteClass: 'mt-1 text-sm text-slate-500',
    hereClass: 'mt-2 text-sm text-slate-400',
    linkClass: 'mt-2 inline-block text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline',
  },
} as const satisfies Record<string, SisterListStyle>;

export type SisterListPreset = keyof typeof SISTER_LIST_PRESETS;

export function resolveSisterListStyle(preset?: SisterListPreset, custom?: Partial<SisterListStyle>): SisterListStyle {
  const base: SisterListStyle = preset ? SISTER_LIST_PRESETS[preset] : {
    articleClass: '',
    wrapHeading: false,
    titleClass: '',
    descriptionClass: '',
    listClass: '',
    nameClass: '',
    noteClass: '',
    hereClass: '',
    linkClass: '',
  };
  return { ...base, ...custom };
}
