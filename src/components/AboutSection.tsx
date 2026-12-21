import { ShieldCheck } from 'lucide-react';
import type { Translations } from '../lib/i18n';

interface AboutSectionProps {
  t: Translations;
}

export function AboutSection({ t }: AboutSectionProps) {
  return (
    <section className="space-y-10">
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {t.about.title}
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 mt-2 leading-relaxed">
          {t.about.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {t.about.steps.map((step) => (
          <div key={step.title} className="neon-panel-subtle rounded-xl p-6 space-y-2.5">
            <h3 className="font-display text-base font-bold text-purple-200">
              {step.title}
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">{step.body}</p>
          </div>
        ))}
      </div>

      <div className="neon-panel rounded-2xl px-6 py-5 flex items-start gap-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
        <ShieldCheck
          className="h-4 w-4 text-purple-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p>{t.about.disclaimer}</p>
      </div>
    </section>
  );
}
