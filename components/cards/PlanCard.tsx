import { Check, CreditCard } from 'lucide-react';
import type { PlanView } from '@/server/services/content';
import { formatSdg } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';

export function PlanCard({ plan, featured = false }: { plan: PlanView; featured?: boolean }) {
  return (
    <article
      className={
        featured
          ? 'relative flex h-full flex-col rounded-2xl border border-primary-500/30 bg-ink-900 p-6 text-surface shadow-lift'
          : 'relative flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-soft'
      }
    >
      {featured ? (
        <span className="absolute -top-3 right-6 rounded-full bg-accent-400 px-3 py-1 text-xs font-bold text-ink-900">
          الأكثر اختياراً
        </span>
      ) : null}
      <div className="flex items-start justify-between gap-2">
        <h3 className={featured ? 'text-xl text-white' : 'text-xl'}>{plan.nameAr}</h3>
        {plan.includesCard ? (
          <Badge tone={featured ? 'gold' : 'info'}>
            <CreditCard className="h-3 w-3" aria-hidden /> بطاقة
          </Badge>
        ) : null}
      </div>

      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className={featured ? 'whitespace-nowrap font-heading text-[1.7rem] font-extrabold text-white' : 'whitespace-nowrap font-heading text-[1.7rem] font-extrabold text-ink'}>
          {formatSdg(plan.priceSdg)}
        </span>
        {plan.priceSdg > 0 ? (
          <span className={featured ? 'whitespace-nowrap text-xs text-ink-300' : 'whitespace-nowrap text-xs text-ink-500'}>
            / {plan.durationDays ? `${plan.durationDays} يوماً` : 'اشتراك'}
          </span>
        ) : null}
      </p>

      <ul className={featured ? 'mt-5 flex-1 space-y-2.5 text-sm text-ink-300' : 'mt-5 flex-1 space-y-2.5 text-sm text-ink-700'}>
        {plan.benefits.map((benefit) => (
          <li key={benefit} className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" aria-hidden />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>

      <ButtonLink
        href={plan.priceSdg === 0 ? '/dashboard/card' : '/dashboard/payment'}
        variant={featured ? 'gold' : 'outline'}
        className="mt-6 w-full"
      >
        {plan.priceSdg === 0 ? 'عرض العضوية' : 'اختر هذه الفئة'}
      </ButtonLink>
    </article>
  );
}
